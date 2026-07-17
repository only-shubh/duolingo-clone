import random

from app.models import Exercise
from app.schemas.exercise import ExercisePublic


def serialize_exercise_public(exercise: Exercise) -> ExercisePublic:
    """Builds the client-safe view of an exercise.

    For `match_pairs`, the right-hand column is reshuffled on every call so the
    pairing can't be memorized by position; `correct_answer.mapping` is keyed
    by id, so shuffling display order never affects correctness.
    """
    payload = exercise.payload
    if exercise.type == "match_pairs":
        right = list(payload.get("right", []))
        random.shuffle(right)
        payload = {**payload, "right": right}

    return ExercisePublic(
        id=exercise.id,
        order=exercise.order,
        type=exercise.type,
        prompt=exercise.prompt,
        payload=payload,
    )
