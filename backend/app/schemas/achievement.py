from datetime import datetime

from pydantic import BaseModel


class AchievementPublic(BaseModel):
    id: int
    code: str
    title: str
    description: str
    icon_slug: str
    earned: bool
    earned_at: datetime | None
