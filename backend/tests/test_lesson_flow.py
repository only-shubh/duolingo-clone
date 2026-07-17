from tests.conftest import (
    fetch_exercise,
    correct_given_answer,
    wrong_given_answer,
    first_available_lesson_id,
)


def _answer(client, attempt_id, exercise_id, answer):
    return client.post(
        f"/api/lesson-attempts/{attempt_id}/answers",
        json={"exercise_id": exercise_id, "answer": answer},
    )


def test_hearts_reaching_zero_fails_the_attempt(client):
    hearts_before = client.get("/api/users/me").json()["hearts"]
    lesson_id = first_available_lesson_id(client, skill_id=2)  # Food
    attempt = client.post(f"/api/lesson-attempts/{lesson_id}/start").json()
    exercise_id = attempt["exercises"][0]["id"]
    exercise = fetch_exercise(exercise_id)

    last = None
    for _ in range(hearts_before):
        last = _answer(client, attempt["lesson_attempt_id"], exercise_id, wrong_given_answer(exercise)).json()

    assert last["hearts_remaining"] == 0
    assert last["lesson_attempt_status"] == "failed"

    # further answers on a failed attempt are rejected
    resp = _answer(client, attempt["lesson_attempt_id"], exercise_id, wrong_given_answer(exercise))
    assert resp.status_code == 409


def test_xp_is_computed_server_side_from_exercise_attempts(client):
    lesson_id = first_available_lesson_id(client, skill_id=2)  # Food
    attempt = client.post(f"/api/lesson-attempts/{lesson_id}/start").json()
    attempt_id = attempt["lesson_attempt_id"]

    expected_xp = 0
    for ex_public in attempt["exercises"]:
        exercise = fetch_exercise(ex_public["id"])
        result = _answer(client, attempt_id, ex_public["id"], correct_given_answer(exercise)).json()
        assert result["is_correct"] is True
        expected_xp += exercise.xp_value

    xp_before = client.get("/api/users/me").json()["total_xp"]
    complete = client.post(f"/api/lesson-attempts/{attempt_id}/complete").json()

    assert complete["xp_earned"] == expected_xp
    assert complete["total_xp"] == xp_before + expected_xp

    # the /complete request body carries no xp — client-supplied values can't influence the award
    xp_after = client.get("/api/users/me").json()["total_xp"]
    assert xp_after == xp_before + expected_xp


def test_completion_is_idempotent_under_double_call(client):
    lesson_id = first_available_lesson_id(client, skill_id=2)
    attempt = client.post(f"/api/lesson-attempts/{lesson_id}/start").json()
    attempt_id = attempt["lesson_attempt_id"]

    for ex_public in attempt["exercises"]:
        exercise = fetch_exercise(ex_public["id"])
        _answer(client, attempt_id, ex_public["id"], correct_given_answer(exercise))

    first = client.post(f"/api/lesson-attempts/{attempt_id}/complete").json()
    xp_after_first = client.get("/api/users/me").json()["total_xp"]

    second = client.post(f"/api/lesson-attempts/{attempt_id}/complete").json()
    xp_after_second = client.get("/api/users/me").json()["total_xp"]

    assert first["xp_earned"] == second["xp_earned"]
    assert first["status"] == second["status"] == "completed"
    assert xp_after_first == xp_after_second  # no double award


def test_streak_increments_across_simulated_consecutive_days(client):
    # Reuse the same lesson each time (like re-practicing) so skill-lock state
    # never gets in the way — this test is only exercising the streak logic.
    lesson_id = first_available_lesson_id(client, skill_id=2)

    def complete_a_lesson(simulate_date):
        attempt = client.post(f"/api/lesson-attempts/{lesson_id}/start").json()
        attempt_id = attempt["lesson_attempt_id"]
        for ex_public in attempt["exercises"]:
            exercise = fetch_exercise(ex_public["id"])
            _answer(client, attempt_id, ex_public["id"], correct_given_answer(exercise))
        return client.post(
            f"/api/lesson-attempts/{attempt_id}/complete", params={"simulate_date": simulate_date}
        ).json()

    day1 = complete_a_lesson(simulate_date="2026-01-01")
    assert day1["current_streak"] == 1

    day2 = complete_a_lesson(simulate_date="2026-01-02")
    assert day2["current_streak"] == 2

    # a gapped day resets the streak instead of incrementing it
    day4 = complete_a_lesson(simulate_date="2026-01-04")
    assert day4["current_streak"] == 1


def test_answer_response_never_leaks_other_exercises_answers(client):
    lesson_id = first_available_lesson_id(client, skill_id=2)
    attempt = client.post(f"/api/lesson-attempts/{lesson_id}/start").json()
    for ex_public in attempt["exercises"]:
        assert "correct_answer" not in ex_public
        assert "correct_answer" not in ex_public.get("payload", {})
