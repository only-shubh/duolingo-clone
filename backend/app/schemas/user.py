from datetime import date, datetime

from pydantic import BaseModel


class UserPublic(BaseModel):
    id: int
    username: str
    display_name: str
    timezone: str
    active_course_id: int | None
    current_streak: int
    longest_streak: int
    last_active_date: date | None
    total_xp: int
    hearts: int
    max_hearts: int
    hearts_last_refilled_at: datetime
    gems: int
    daily_xp_goal: int

    model_config = {"from_attributes": True}


class UserStats(BaseModel):
    total_xp: int
    current_streak: int
    longest_streak: int
    skills_completed: int
    lessons_completed: int
    achievements_earned: int
    daily_xp_today: int
    daily_xp_goal: int


class HeartsRefillResponse(BaseModel):
    hearts: int
    max_hearts: int
    hearts_last_refilled_at: str
