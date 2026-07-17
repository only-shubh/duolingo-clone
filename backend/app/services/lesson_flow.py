from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models import (
    Lesson,
    Exercise,
    LessonAttempt,
    ExerciseAttempt,
    ActivityLog,
    User,
)
from app.services.answers import check_answer
from app.services.dates import local_today
from app.services.streak import update_streak
from app.services.progress import (
    get_or_create_skill_progress,
    get_or_create_lesson_progress,
    recompute_skill_progress,
    recompute_unlocks,
)
from app.services.achievements import check_and_award_achievements


def start_attempt(db: Session, user: User, lesson: Lesson) -> LessonAttempt:
    attempt = LessonAttempt(
        user_id=user.id,
        lesson_id=lesson.id,
        started_at=datetime.now(timezone.utc),
        status="in_progress",
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt


def submit_answer(db: Session, user: User, attempt: LessonAttempt, exercise: Exercise, given_answer) -> dict:
    if attempt.user_id != user.id:
        raise HTTPException(status_code=403, detail="Attempt does not belong to current user")
    if attempt.status != "in_progress":
        raise HTTPException(status_code=409, detail="Lesson attempt is not in progress")
    if exercise.lesson_id != attempt.lesson_id:
        raise HTTPException(status_code=400, detail="Exercise does not belong to this attempt's lesson")

    prior_attempts = db.scalar(
        select(func.count(ExerciseAttempt.id)).where(
            ExerciseAttempt.lesson_attempt_id == attempt.id,
            ExerciseAttempt.exercise_id == exercise.id,
        )
    )
    is_correct = check_answer(exercise, given_answer)

    db.add(
        ExerciseAttempt(
            lesson_attempt_id=attempt.id,
            exercise_id=exercise.id,
            attempt_number=prior_attempts + 1,
            given_answer=given_answer,
            is_correct=is_correct,
            answered_at=datetime.now(timezone.utc),
        )
    )
    db.flush()  # make this attempt visible to the exercises_remaining count below (autoflush is off)

    if not is_correct:
        user.hearts = max(0, user.hearts - 1)
        if user.hearts == 0:
            attempt.status = "failed"
            attempt.completed_at = datetime.now(timezone.utc)
            _finalize_attempt(db, user, attempt)

    exercises_remaining = _exercises_remaining(db, attempt)

    db.commit()
    db.refresh(attempt)

    return {
        "is_correct": is_correct,
        "hearts_remaining": user.hearts,
        "correct_answer": exercise.correct_answer,
        "lesson_attempt_status": attempt.status,
        "exercises_remaining": exercises_remaining,
    }


def _exercises_remaining(db: Session, attempt: LessonAttempt) -> int:
    total = db.scalar(select(func.count(Exercise.id)).where(Exercise.lesson_id == attempt.lesson_id))
    correctly_answered = db.scalar(
        select(func.count(func.distinct(ExerciseAttempt.exercise_id))).where(
            ExerciseAttempt.lesson_attempt_id == attempt.id,
            ExerciseAttempt.is_correct.is_(True),
        )
    )
    return max(0, total - correctly_answered)


def complete_attempt(db: Session, user: User, attempt: LessonAttempt, simulate_date: str | None = None) -> dict:
    if attempt.user_id != user.id:
        raise HTTPException(status_code=403, detail="Attempt does not belong to current user")

    if attempt.status == "in_progress":
        attempt.status = "completed"
        attempt.completed_at = datetime.now(timezone.utc)
        result = _finalize_attempt(db, user, attempt, simulate_date)
        db.commit()
    else:
        # Already finalized (either completed here or failed inside /answers) — no side effects.
        result = _read_finalized_result(db, user, attempt)

    return result


def _finalize_attempt(db: Session, user: User, attempt: LessonAttempt, simulate_date: str | None = None) -> dict:
    """Compute XP/counts from ExerciseAttempt rows and persist all downstream effects.

    Called exactly once per attempt, either from complete_attempt (success) or
    from submit_answer when hearts hit zero (failure).
    """
    exercises = db.scalars(select(Exercise).where(Exercise.lesson_id == attempt.lesson_id)).all()
    attempts_by_exercise: dict[int, list[ExerciseAttempt]] = {}
    for ea in db.scalars(
        select(ExerciseAttempt).where(ExerciseAttempt.lesson_attempt_id == attempt.id)
    ):
        attempts_by_exercise.setdefault(ea.exercise_id, []).append(ea)

    correct_count = 0
    incorrect_count = 0
    xp_earned = 0
    hearts_lost = 0
    for exercise in exercises:
        eas = attempts_by_exercise.get(exercise.id, [])
        if not eas:
            continue
        hearts_lost += sum(1 for ea in eas if not ea.is_correct)
        if any(ea.is_correct for ea in eas):
            correct_count += 1
            xp_earned += exercise.xp_value
        else:
            incorrect_count += 1

    attempt.hearts_lost = hearts_lost
    attempt.xp_earned = xp_earned

    user.total_xp += xp_earned

    today = local_today(user, simulate_date)
    log = db.scalar(
        select(ActivityLog).where(ActivityLog.user_id == user.id, ActivityLog.activity_date == today)
    )
    if log:
        log.xp_earned += xp_earned
    else:
        db.add(ActivityLog(user_id=user.id, activity_date=today, xp_earned=xp_earned))

    newly_unlocked: list[int] = []
    newly_earned: list[str] = []

    if attempt.status == "completed":
        lesson = db.get(Lesson, attempt.lesson_id)
        skill_progress = get_or_create_skill_progress(db, user, lesson.skill)
        lesson_progress = get_or_create_lesson_progress(db, user, lesson, skill_progress)
        lesson_progress.best_correct_count = max(lesson_progress.best_correct_count, correct_count)
        lesson_progress.times_completed += 1
        lesson_progress.last_completed_at = datetime.now(timezone.utc)
        lesson_progress.status = "completed"

        recompute_skill_progress(db, user, lesson.skill)
        update_streak(user, today)
        newly_unlocked = recompute_unlocks(db, user)
        newly_earned = check_and_award_achievements(db, user)

    daily_goal_met = (log.xp_earned if log else xp_earned) >= user.daily_xp_goal

    return {
        "lesson_attempt_id": attempt.id,
        "status": attempt.status,
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "xp_earned": xp_earned,
        "hearts_remaining": user.hearts,
        "total_xp": user.total_xp,
        "current_streak": user.current_streak,
        "daily_xp_goal_met": daily_goal_met,
        "newly_unlocked_skill_ids": newly_unlocked,
        "newly_earned_achievement_codes": newly_earned,
    }


def _read_finalized_result(db: Session, user: User, attempt: LessonAttempt) -> dict:
    today = local_today(user)
    log = db.scalar(
        select(ActivityLog).where(ActivityLog.user_id == user.id, ActivityLog.activity_date == today)
    )
    return {
        "lesson_attempt_id": attempt.id,
        "status": attempt.status,
        "correct_count": db.scalar(
            select(func.count(func.distinct(ExerciseAttempt.exercise_id))).where(
                ExerciseAttempt.lesson_attempt_id == attempt.id, ExerciseAttempt.is_correct.is_(True)
            )
        )
        or 0,
        "incorrect_count": 0,
        "xp_earned": attempt.xp_earned,
        "hearts_remaining": user.hearts,
        "total_xp": user.total_xp,
        "current_streak": user.current_streak,
        "daily_xp_goal_met": (log.xp_earned if log else 0) >= user.daily_xp_goal,
        "newly_unlocked_skill_ids": [],
        "newly_earned_achievement_codes": [],
    }
