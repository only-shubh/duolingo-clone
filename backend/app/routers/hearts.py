from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas.user import HeartsRefillResponse
from app.services.hearts import refill_hearts

router = APIRouter(prefix="/api/hearts", tags=["hearts"])


@router.post("/refill", response_model=HeartsRefillResponse)
def refill(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Mocked practice refill (stands in for a real practice-mode mini-lesson)."""
    refill_hearts(user)
    db.commit()
    return HeartsRefillResponse(
        hearts=user.hearts,
        max_hearts=user.max_hearts,
        hearts_last_refilled_at=user.hearts_last_refilled_at.isoformat(),
    )
