from datetime import datetime, date, timezone

from sqlalchemy import ForeignKey, String, Integer, DateTime, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True)
    display_name: Mapped[str] = mapped_column(String(128))
    timezone: Mapped[str] = mapped_column(String(64), default="UTC")
    active_course_id: Mapped[int | None] = mapped_column(ForeignKey("courses.id"), nullable=True)

    current_streak: Mapped[int] = mapped_column(Integer, default=0)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0)
    last_active_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    total_xp: Mapped[int] = mapped_column(Integer, default=0)
    hearts: Mapped[int] = mapped_column(Integer, default=5)
    max_hearts: Mapped[int] = mapped_column(Integer, default=5)
    hearts_last_refilled_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    gems: Mapped[int] = mapped_column(Integer, default=0)
    daily_xp_goal: Mapped[int] = mapped_column(Integer, default=30)

    active_course: Mapped["Course | None"] = relationship()
