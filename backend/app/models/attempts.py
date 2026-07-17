from datetime import datetime

from sqlalchemy import ForeignKey, String, Integer, Boolean, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class LessonAttempt(Base):
    __tablename__ = "lesson_attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id"))
    started_at: Mapped[datetime] = mapped_column(DateTime)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="in_progress")  # in_progress|completed|failed|abandoned
    hearts_lost: Mapped[int] = mapped_column(Integer, default=0)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0)

    exercise_attempts: Mapped[list["ExerciseAttempt"]] = relationship(back_populates="lesson_attempt")


class ExerciseAttempt(Base):
    __tablename__ = "exercise_attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_attempt_id: Mapped[int] = mapped_column(ForeignKey("lesson_attempts.id"))
    exercise_id: Mapped[int] = mapped_column(ForeignKey("exercises.id"))
    attempt_number: Mapped[int] = mapped_column(Integer, default=1)
    given_answer: Mapped[dict] = mapped_column(JSON)
    is_correct: Mapped[bool] = mapped_column(Boolean)
    answered_at: Mapped[datetime] = mapped_column(DateTime)
    response_time_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    lesson_attempt: Mapped["LessonAttempt"] = relationship(back_populates="exercise_attempts")
