from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User

# Explicit assumption (documented in README): no real auth/login flow.
# A single default learner is resolved from a hardcoded username, standing in
# for a session/JWT-derived current user.
DEFAULT_USERNAME = "demo_learner"


def get_current_user(db: Session = Depends(get_db)) -> User:
    user = db.query(User).filter(User.username == DEFAULT_USERNAME).first()
    if not user:
        raise HTTPException(status_code=500, detail="Default demo user not seeded")
    return user
