from app.models import Exercise
from app.services.answers import check_answer


def _exercise(type_, correct_answer):
    return Exercise(type=type_, correct_answer=correct_answer, payload={}, prompt="", order=1, xp_value=10)


def test_multiple_choice():
    ex = _exercise("multiple_choice", {"correct_option_id": "b"})
    assert check_answer(ex, {"selected_option_id": "b"}) is True
    assert check_answer(ex, {"selected_option_id": "a"}) is False


def test_translate_word_bank_exact_sequence():
    ex = _exercise("translate_word_bank", {"tokens": ["me", "llamo", "Ana"]})
    assert check_answer(ex, {"tokens": ["me", "llamo", "Ana"]}) is True
    assert check_answer(ex, {"tokens": ["me", "Ana", "llamo"]}) is False
    assert check_answer(ex, {"tokens": ["me", "llamo"]}) is False  # wrong length


def test_translate_word_bank_normalizes_case_and_whitespace():
    ex = _exercise("translate_word_bank", {"tokens": ["hola"]})
    assert check_answer(ex, {"tokens": [" Hola "]}) is True


def test_match_pairs_requires_full_correct_mapping():
    ex = _exercise("match_pairs", {"mapping": {"l0": "r0", "l1": "r1"}})
    assert check_answer(ex, {"mapping": {"l0": "r0", "l1": "r1"}}) is True
    assert check_answer(ex, {"mapping": {"l0": "r0", "l1": "r2"}}) is False
    assert check_answer(ex, {"mapping": {"l0": "r0"}}) is False  # missing pair


def test_fill_blank_accepts_alternates():
    ex = _exercise("fill_blank", {"text": "gato", "accepted_alternates": ["el gato"]})
    assert check_answer(ex, {"text": "Gato"}) is True
    assert check_answer(ex, {"text": "El Gato"}) is True
    assert check_answer(ex, {"text": "perro"}) is False


def test_type_answer_normalizes_trim_and_case():
    ex = _exercise("type_answer", {"text": "gracias", "accepted_alternates": []})
    assert check_answer(ex, {"text": "  GRACIAS  "}) is True
    assert check_answer(ex, {"text": "de nada"}) is False


def test_malformed_answer_shape_is_rejected_not_crashed():
    ex = _exercise("type_answer", {"text": "gracias", "accepted_alternates": []})
    assert check_answer(ex, "gracias") is False
    assert check_answer(ex, {}) is False
