from typing import Any

from pydantic import BaseModel

from app.schemas.exercise import ExercisePublic


class StartAttemptResponse(BaseModel):
    lesson_attempt_id: int
    lesson_id: int
    status: str
    exercises: list[ExercisePublic]


class AnswerRequest(BaseModel):
    exercise_id: int
    answer: Any


class AnswerResponse(BaseModel):
    is_correct: bool
    hearts_remaining: int
    correct_answer: Any
    lesson_attempt_status: str
    exercises_remaining: int


class CompleteResponse(BaseModel):
    lesson_attempt_id: int
    status: str
    correct_count: int
    incorrect_count: int
    xp_earned: int
    hearts_remaining: int
    total_xp: int
    current_streak: int
    daily_xp_goal_met: bool
    newly_unlocked_skill_ids: list[int]
    newly_earned_achievement_codes: list[str]
