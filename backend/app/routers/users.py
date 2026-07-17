from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import User, UserSkillProgress, UserLessonProgress, UserAchievement, ActivityLog
from app.schemas.user import UserPublic, UserStats
from app.services.hearts import apply_lazy_regen
from app.services.dates import local_today

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/me", response_model=UserPublic)
def get_me(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    apply_lazy_regen(user)
    db.commit()
    return UserPublic.model_validate(user)


@router.get("/me/stats", response_model=UserStats)
def get_my_stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    skills_completed = len(
        db.scalars(
            select(UserSkillProgress.id).where(
                UserSkillProgress.user_id == user.id, UserSkillProgress.status == "completed"
            )
        ).all()
    )
    lessons_completed = len(
        db.scalars(
            select(UserLessonProgress.id).where(
                UserLessonProgress.user_id == user.id, UserLessonProgress.status == "completed"
            )
        ).all()
    )
    achievements_earned = len(
        db.scalars(select(UserAchievement.id).where(UserAchievement.user_id == user.id)).all()
    )
    today = local_today(user)
    today_log = db.scalar(
        select(ActivityLog).where(ActivityLog.user_id == user.id, ActivityLog.activity_date == today)
    )
    return UserStats(
        total_xp=user.total_xp,
        current_streak=user.current_streak,
        longest_streak=user.longest_streak,
        skills_completed=skills_completed,
        lessons_completed=lessons_completed,
        achievements_earned=achievements_earned,
        daily_xp_today=today_log.xp_earned if today_log else 0,
        daily_xp_goal=user.daily_xp_goal,
    )
