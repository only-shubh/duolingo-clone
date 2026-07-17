from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Lesson, LessonAttempt, Exercise, User
from app.schemas.attempt import (
    StartAttemptResponse,
    AnswerRequest,
    AnswerResponse,
    CompleteResponse,
)
from app.services import lesson_flow
from app.services.hearts import apply_lazy_regen
from app.services.serialize import serialize_exercise_public

router = APIRouter(prefix="/api/lesson-attempts", tags=["lesson-attempts"])


@router.post("/{lesson_id}/start", response_model=StartAttemptResponse)
def start(lesson_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    lesson = db.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    apply_lazy_regen(user)
    if user.hearts <= 0:
        raise HTTPException(status_code=422, detail="No hearts remaining")

    attempt = lesson_flow.start_attempt(db, user, lesson)
    exercises = [serialize_exercise_public(e) for e in lesson.exercises]
    return StartAttemptResponse(
        lesson_attempt_id=attempt.id,
        lesson_id=lesson.id,
        status=attempt.status,
        exercises=exercises,
    )


@router.post("/{attempt_id}/answers", response_model=AnswerResponse)
def answer(
    attempt_id: int,
    body: AnswerRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    attempt = db.get(LessonAttempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail="Lesson attempt not found")
    exercise = db.get(Exercise, body.exercise_id)
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    result = lesson_flow.submit_answer(db, user, attempt, exercise, body.answer)
    return AnswerResponse(**result)


@router.post("/{attempt_id}/complete", response_model=CompleteResponse)
def complete(
    attempt_id: int,
    simulate_date: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """`simulate_date` (YYYY-MM-DD) is a non-production override for testing streak
    increments without waiting real days. See README assumptions."""
    attempt = db.get(LessonAttempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail="Lesson attempt not found")

    result = lesson_flow.complete_attempt(db, user, attempt, simulate_date)
    return CompleteResponse(**result)
