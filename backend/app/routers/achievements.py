from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Achievement, UserAchievement, User
from app.schemas.achievement import AchievementPublic

router = APIRouter(prefix="/api/achievements", tags=["achievements"])


@router.get("", response_model=list[AchievementPublic])
def list_achievements(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    earned = {
        ua.achievement_id: ua.earned_at
        for ua in db.scalars(select(UserAchievement).where(UserAchievement.user_id == user.id))
    }
    result = []
    for a in db.scalars(select(Achievement)):
        result.append(
            AchievementPublic(
                id=a.id,
                code=a.code,
                title=a.title,
                description=a.description,
                icon_slug=a.icon_slug,
                earned=a.id in earned,
                earned_at=earned.get(a.id),
            )
        )
    return result
