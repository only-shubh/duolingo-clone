import os
import tempfile

import pytest

_fd, _path = tempfile.mkstemp(suffix=".db")
os.close(_fd)
os.environ["DATABASE_PATH"] = _path
os.environ["CORS_ORIGINS"] = "http://localhost:3000"

from app.db import Base, engine, SessionLocal  # noqa: E402
from app.seed import seed_if_empty  # noqa: E402
from app.main import app  # noqa: E402

from fastapi.testclient import TestClient  # noqa: E402


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed_if_empty()
    with TestClient(app) as c:
        yield c


def fetch_exercise(exercise_id: int):
    """Short-lived session for white-box test lookups of the private `correct_answer`."""
    from app.models import Exercise

    session = SessionLocal()
    try:
        return session.get(Exercise, exercise_id)
    finally:
        session.close()


def correct_given_answer(exercise) -> dict:
    """Builds a client-shaped `answer` payload that satisfies `exercise.correct_answer`."""
    if exercise.type == "multiple_choice":
        return {"selected_option_id": exercise.correct_answer["correct_option_id"]}
    if exercise.type == "translate_word_bank":
        return {"tokens": exercise.correct_answer["tokens"]}
    if exercise.type == "match_pairs":
        return {"mapping": exercise.correct_answer["mapping"]}
    if exercise.type in ("fill_blank", "type_answer"):
        return {"text": exercise.correct_answer["text"]}
    raise ValueError(f"unknown exercise type {exercise.type}")


def wrong_given_answer(exercise) -> dict:
    if exercise.type == "multiple_choice":
        return {"selected_option_id": "__not_a_real_option__"}
    if exercise.type == "translate_word_bank":
        return {"tokens": ["__wrong__"]}
    if exercise.type == "match_pairs":
        return {"mapping": {k: "__wrong__" for k in exercise.correct_answer["mapping"]}}
    return {"text": "__wrong__"}


def first_available_lesson_id(client, skill_id: int) -> int:
    lessons = client.get(f"/api/skills/{skill_id}/lessons").json()["lessons"]
    return next(l["id"] for l in lessons if l["status"] == "available")
