from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Achievement, UserAchievement, User, UserSkillProgress, UserLessonProgress


def _current_value(db: Session, user: User, criteria_type: str) -> int:
    if criteria_type == "streak":
        return user.current_streak
    if criteria_type == "total_xp":
        return user.total_xp
    if criteria_type == "lessons_completed":
        return len(
            db.scalars(
                select(UserLessonProgress.id).where(
                    UserLessonProgress.user_id == user.id, UserLessonProgress.status == "completed"
                )
            ).all()
        )
    if criteria_type == "skills_completed":
        return len(
            db.scalars(
                select(UserSkillProgress.id).where(
                    UserSkillProgress.user_id == user.id, UserSkillProgress.status == "completed"
                )
            ).all()
        )
    return 0


def check_and_award_achievements(db: Session, user: User) -> list[str]:
    """Evaluate all achievements the user hasn't earned yet; award any newly met. Returns codes."""
    earned_ids = {
        ua.achievement_id
        for ua in db.scalars(select(UserAchievement).where(UserAchievement.user_id == user.id))
    }
    newly_earned: list[str] = []
    for achievement in db.scalars(select(Achievement)):
        if achievement.id in earned_ids:
            continue
        value = _current_value(db, user, achievement.criteria_type)
        if value >= achievement.criteria_value:
            db.add(
                UserAchievement(
                    user_id=user.id,
                    achievement_id=achievement.id,
                    earned_at=datetime.now(timezone.utc),
                )
            )
            newly_earned.append(achievement.code)
    if newly_earned:
        db.flush()
    return newly_earned
