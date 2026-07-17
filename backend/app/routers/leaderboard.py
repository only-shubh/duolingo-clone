from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import User, ActivityLog
from app.schemas.leaderboard import LeaderboardResponse, LeaderboardEntry
from app.services.dates import local_today

router = APIRouter(prefix="/api/leaderboard", tags=["leaderboard"])


@router.get("", response_model=LeaderboardResponse)
def get_leaderboard(
    scope: str = Query("weekly", pattern="^weekly$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Server-UTC week boundary (Monday start) — documented simplification vs. per-user-timezone weeks.
    today = local_today(user)
    week_start = today - timedelta(days=today.weekday())

    peers = db.scalars(select(User).where(User.active_course_id == user.active_course_id)).all()
    peer_ids = [p.id for p in peers]

    xp_by_user = dict(
        db.execute(
            select(ActivityLog.user_id, func.sum(ActivityLog.xp_earned))
            .where(ActivityLog.user_id.in_(peer_ids), ActivityLog.activity_date >= week_start)
            .group_by(ActivityLog.user_id)
        ).all()
    )

    ranked = sorted(peers, key=lambda p: xp_by_user.get(p.id, 0), reverse=True)
    entries = [
        LeaderboardEntry(
            rank=i + 1,
            user_id=p.id,
            display_name=p.display_name,
            xp=xp_by_user.get(p.id, 0),
            is_current_user=(p.id == user.id),
        )
        for i, p in enumerate(ranked)
    ]

    return LeaderboardResponse(scope=scope, entries=entries)
