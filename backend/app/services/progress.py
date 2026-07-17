from datetime import datetime, timezone

from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models import Skill, Lesson, UserSkillProgress, UserLessonProgress, User


def get_or_create_skill_progress(db: Session, user: User, skill: Skill) -> UserSkillProgress:
    row = db.scalar(
        select(UserSkillProgress).where(
            UserSkillProgress.user_id == user.id, UserSkillProgress.skill_id == skill.id
        )
    )
    if row:
        return row
    initial_status = "available" if skill.prerequisite_skill_id is None else "locked"
    row = UserSkillProgress(user_id=user.id, skill_id=skill.id, status=initial_status)
    db.add(row)
    db.flush()
    return row


def get_or_create_lesson_progress(db: Session, user: User, lesson: Lesson, skill_progress: UserSkillProgress) -> UserLessonProgress:
    row = db.scalar(
        select(UserLessonProgress).where(
            UserLessonProgress.user_id == user.id, UserLessonProgress.lesson_id == lesson.id
        )
    )
    if row:
        return row
    status = "locked" if skill_progress.status == "locked" else "available"
    row = UserLessonProgress(user_id=user.id, lesson_id=lesson.id, status=status)
    db.add(row)
    db.flush()
    return row


def recompute_unlocks(db: Session, user: User) -> list[int]:
    """Flip any newly-eligible skill from locked -> available. Returns newly unlocked skill ids.

    A skill is available when prerequisite_skill_id IS NULL, or the
    prerequisite's UserSkillProgress.status == 'completed'.
    """
    if not user.active_course_id:
        return []

    skills = db.scalars(
        select(Skill).join(Skill.unit).where(Skill.unit.has(course_id=user.active_course_id))
    ).all()
    progress_by_skill_id = {sp.skill_id: sp for sp in get_or_create_all_skill_progress(db, user, skills)}

    newly_unlocked: list[int] = []
    for skill in skills:
        sp = progress_by_skill_id[skill.id]
        if sp.status != "locked":
            continue
        if skill.prerequisite_skill_id is None:
            eligible = True
        else:
            prereq_progress = progress_by_skill_id.get(skill.prerequisite_skill_id)
            eligible = bool(prereq_progress and prereq_progress.status == "completed")
        if eligible:
            sp.status = "available"
            newly_unlocked.append(skill.id)

    if newly_unlocked:
        db.flush()
        # Unlocking a skill makes its first lesson available; refresh lesson rows lazily.
        for skill in skills:
            if skill.id in newly_unlocked:
                for lesson in skill.lessons:
                    get_or_create_lesson_progress(db, user, lesson, progress_by_skill_id[skill.id])
        db.flush()

    return newly_unlocked


def get_or_create_all_skill_progress(db: Session, user: User, skills: list[Skill]) -> list[UserSkillProgress]:
    existing = {
        sp.skill_id: sp
        for sp in db.scalars(
            select(UserSkillProgress).where(
                UserSkillProgress.user_id == user.id,
                UserSkillProgress.skill_id.in_([s.id for s in skills]),
            )
        )
    }
    result = []
    for skill in skills:
        if skill.id in existing:
            result.append(existing[skill.id])
        else:
            result.append(get_or_create_skill_progress(db, user, skill))
    return result


def recompute_skill_progress(db: Session, user: User, skill: Skill) -> UserSkillProgress:
    """Aggregate this skill's lesson progress rows into crowns / completion status."""
    sp = get_or_create_skill_progress(db, user, skill)
    lessons = skill.lessons
    lesson_progress = {
        lp.lesson_id: lp
        for lp in db.scalars(
            select(UserLessonProgress).where(
                UserLessonProgress.user_id == user.id,
                UserLessonProgress.lesson_id.in_([l.id for l in lessons]),
            )
        )
    }
    completed_count = sum(
        1 for l in lessons if lesson_progress.get(l.id) and lesson_progress[l.id].times_completed >= 1
    )
    sp.crowns = min(completed_count, len(lessons)) if lessons else 0
    if lessons and completed_count >= len(lessons):
        if sp.status != "completed":
            sp.times_completed += 1
        sp.status = "completed"
        sp.last_completed_at = datetime.now(timezone.utc)
    elif sp.status == "locked" and completed_count > 0:
        sp.status = "available"
    db.flush()
    return sp
