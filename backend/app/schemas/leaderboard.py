from pydantic import BaseModel


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    display_name: str
    xp: int
    is_current_user: bool


class LeaderboardResponse(BaseModel):
    scope: str
    entries: list[LeaderboardEntry]
