from datetime import date, datetime
from zoneinfo import ZoneInfo

from app.models import User


def local_today(user: User, simulate_date: str | None = None) -> date:
    """The single source of truth for 'what day is it' for a given user.

    All streak / ActivityLog date comparisons must go through this function
    rather than comparing against server UTC `date.today()` directly.
    """
    if simulate_date:
        return date.fromisoformat(simulate_date)
    try:
        tz = ZoneInfo(user.timezone or "UTC")
    except Exception:
        tz = ZoneInfo("UTC")
    return datetime.now(tz).date()
