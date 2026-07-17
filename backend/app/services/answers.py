from typing import Any

from app.models import Exercise


def _normalize(s: str) -> str:
    return s.strip().lower()


def check_answer(exercise: Exercise, given: Any) -> bool:
    """Server-side-only comparison against Exercise.correct_answer.

    `given` is whatever JSON the client submitted for `answer`; shape is
    validated per exercise type before comparison.
    """
    correct = exercise.correct_answer
    etype = exercise.type

    if not isinstance(given, dict):
        return False

    if etype == "multiple_choice":
        return given.get("selected_option_id") == correct.get("correct_option_id")

    if etype == "translate_word_bank":
        given_tokens = given.get("tokens")
        if not isinstance(given_tokens, list):
            return False
        expected = correct.get("tokens", [])
        if len(given_tokens) != len(expected):
            return False
        return all(_normalize(str(a)) == _normalize(str(b)) for a, b in zip(given_tokens, expected))

    if etype == "match_pairs":
        given_mapping = given.get("mapping")
        if not isinstance(given_mapping, dict):
            return False
        expected_mapping = correct.get("mapping", {})
        if set(given_mapping.keys()) != set(expected_mapping.keys()):
            return False
        return all(given_mapping[k] == expected_mapping[k] for k in expected_mapping)

    if etype in ("fill_blank", "type_answer"):
        text = given.get("text")
        if not isinstance(text, str):
            return False
        accepted = [correct.get("text", "")] + list(correct.get("accepted_alternates", []))
        return _normalize(text) in {_normalize(a) for a in accepted}

    return False
