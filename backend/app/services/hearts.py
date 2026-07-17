from datetime import datetime, timedelta, timezone

from app.models import User

REGEN_INTERVAL_MINUTES = 30  # +1 heart every 30 minutes, capped at max_hearts


def apply_lazy_regen(user: User) -> None:
    """Lazily regenerate hearts based on elapsed time since the last refill.

    Computed on read/use rather than via a background job, per the assignment's
    24h-project scope. Mutates `user` in place; caller is responsible for commit.
    """
    if user.hearts >= user.max_hearts:
        user.hearts_last_refilled_at = datetime.now(timezone.utc)
        return

    last = user.hearts_last_refilled_at
    if last.tzinfo is None:
        last = last.replace(tzinfo=timezone.utc)
    elapsed_minutes = (datetime.now(timezone.utc) - last).total_seconds() / 60
    hearts_to_add = int(elapsed_minutes // REGEN_INTERVAL_MINUTES)
    if hearts_to_add <= 0:
        return

    user.hearts = min(user.max_hearts, user.hearts + hearts_to_add)
    # Advance the clock by exactly the minutes consumed, so partial progress
    # toward the next heart isn't lost.
    consumed_minutes = hearts_to_add * REGEN_INTERVAL_MINUTES
    user.hearts_last_refilled_at = last + timedelta(minutes=consumed_minutes)


def refill_hearts(user: User) -> None:
    user.hearts = user.max_hearts
    user.hearts_last_refilled_at = datetime.now(timezone.utc)
