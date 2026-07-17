from datetime import date, timedelta

from app.models import User


def update_streak(user: User, today: date) -> None:
    """Advance the user's streak based on `local_today(user)`. Idempotent per day."""
    if user.last_active_date == today:
        return  # already logged activity today, no change
    if user.last_active_date == today - timedelta(days=1):
        user.current_streak += 1
    else:
        user.current_streak = 1
    user.longest_streak = max(user.longest_streak, user.current_streak)
    user.last_active_date = today
