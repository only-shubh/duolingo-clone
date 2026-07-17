# API Contract — Duolingo Clone

Base URL: `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:8000`). All routes below are relative to that base and already include the `/api` prefix.

This is the ground truth handed to the frontend. Backend and frontend were built by two different AI tools against this document — if the running API ever disagrees with this file, the file should be updated to match reality, not silently drifted from.

## Conventions

- All request/response bodies are JSON.
- There is no login flow. The backend resolves a single hardcoded demo user server-side (`app/deps.py`); the frontend never sends a user id or auth header.
- **`Exercise.correct_answer` is never sent to the client** except in the `AnswerResponse` for the specific exercise just answered.
- Errors use a shared shape so the frontend can have one `ApiError` type:
  ```json
  { "error": "string", "detail": "string" }
  ```
  HTTP status carries the semantics: `404` not found, `409` conflict (e.g. answering a non-in-progress attempt), `422` unprocessable (e.g. starting a lesson with 0 hearts), `400` bad request.
- Dates are `YYYY-MM-DD`. Datetimes are ISO-8601 UTC.

---

## `GET /api/health`

Liveness check. `{"status": "ok"}`.

---

## `GET /api/path`

Returns the learner's active course as a unit → skill tree, with per-skill lock/unlock status and crowns already resolved server-side. Also runs `recompute_unlocks` as a side effect, so calling this always reflects the latest unlock state.

**Response** (`PathResponse`):
```json
{
  "course_id": 1,
  "course_name": "Spanish",
  "units": [
    {
      "id": 1, "order": 1, "title": "Basics", "description": "...", "color_theme": "green",
      "skills": [
        { "id": 1, "order": 1, "title": "Greetings", "icon_slug": "hand",
          "status": "completed", "crowns": 2, "lesson_count": 2 },
        { "id": 2, "order": 2, "title": "Food", "icon_slug": "utensils",
          "status": "available", "crowns": 1, "lesson_count": 2 },
        { "id": 3, "order": 3, "title": "Animals", "icon_slug": "paw-print",
          "status": "locked", "crowns": 0, "lesson_count": 2 }
      ]
    }
  ]
}
```
`status` is one of `locked | available | completed`.

---

## `GET /api/skills/{skill_id}/lessons`

**Response** (`SkillLessonsResponse`):
```json
{
  "skill_id": 2, "skill_title": "Food",
  "lessons": [
    { "id": 3, "order": 1, "kind": "normal", "status": "completed", "best_correct_count": 4 },
    { "id": 4, "order": 2, "kind": "normal", "status": "available", "best_correct_count": 0 }
  ]
}
```

---

## `GET /api/lessons/{lesson_id}`

Read-only lesson detail (no attempt created). Same `ExercisePublic` shape as `/start` — see below. Mainly useful for previews; the lesson player should use `/lesson-attempts/{lesson_id}/start` to actually play it.

---

## `POST /api/lesson-attempts/{lesson_id}/start`

Creates a `LessonAttempt(status='in_progress')` and returns the lesson's exercises with **no answers**. Rejects with `422` if the user has 0 hearts.

**Response** (`StartAttemptResponse`):
```json
{
  "lesson_attempt_id": 1,
  "lesson_id": 4,
  "status": "in_progress",
  "exercises": [ /* ExercisePublic[] */ ]
}
```

### `ExercisePublic` shape per type

`payload` never includes the answer. Shapes below are exact.

| `type` | `payload` |
|---|---|
| `multiple_choice` | `{ "question": str, "options": [{"id": str, "text": str}, ...] }` |
| `translate_word_bank` | `{ "source_text": str, "word_bank": [str, ...] }` (pre-shuffled) |
| `match_pairs` | `{ "left": [{"id": str, "text": str}], "right": [{"id": str, "text": str}] }` — `right` order is reshuffled on every fetch; match by `id`, never by position |
| `fill_blank` | `{ "sentence_with_blank": str, "hint"?: str }` |
| `type_answer` | `{ "prompt": str }` |

Every exercise also has: `id: int`, `order: int`, `type: str`, `prompt: str`.

---

## `POST /api/lesson-attempts/{attempt_id}/answers`

**Request** (`AnswerRequest`): `{ "exercise_id": int, "answer": <shape below> }`

### `answer` shape to submit, per type

| `type` | `answer` |
|---|---|
| `multiple_choice` | `{ "selected_option_id": str }` |
| `translate_word_bank` | `{ "tokens": [str, ...] }` — ordered, trimmed/lowercased before comparison |
| `match_pairs` | `{ "mapping": { left_id: right_id, ... } }` — submit the **full** mapping at once; the client may check pairs incrementally in the UI, but the exercise only counts as answered once every pair is included and correct |
| `fill_blank` | `{ "text": str }` |
| `type_answer` | `{ "text": str }` |

**Response** (`AnswerResponse`):
```json
{
  "is_correct": true,
  "hearts_remaining": 4,
  "correct_answer": { "...": "shape matches the type's private correct_answer" },
  "lesson_attempt_status": "in_progress",
  "exercises_remaining": 2
}
```
- `correct_answer` is only ever populated for the exercise just answered — never for the whole lesson.
- On an incorrect answer, a heart is deducted (floor 0). If hearts hit 0, `lesson_attempt_status` becomes `"failed"` in this same response and the attempt is finalized server-side (XP for exercises answered correctly so far is still awarded). Any further call to `/answers` on that attempt returns `409`.
- A wrong answer does not end the lesson — the exercise can be retried (`attempt_number` increments) as long as hearts remain.

---

## `POST /api/lesson-attempts/{attempt_id}/complete`

**Idempotent.** Call this once, when `exercises_remaining` reaches 0. Safe to call again (e.g. after a React remount) — if the attempt is already `completed` or `failed`, it returns the previously computed result with no side effects (XP is not re-awarded).

Query param `simulate_date` (optional, `YYYY-MM-DD`, non-production): overrides "today" for streak/activity-log purposes, for testing streak increments without waiting real days.

**Response** (`CompleteResponse`):
```json
{
  "lesson_attempt_id": 1,
  "status": "completed",
  "correct_count": 4,
  "incorrect_count": 0,
  "xp_earned": 60,
  "hearts_remaining": 4,
  "total_xp": 215,
  "current_streak": 4,
  "daily_xp_goal_met": true,
  "newly_unlocked_skill_ids": [3],
  "newly_earned_achievement_codes": ["first_lesson", "streak_3"]
}
```
Frontend should call this exactly once per session — guard with a `useEffect` ref in addition to the server-side idempotency.

---

## `GET /api/users/me`

**Response** (`UserPublic`):
```json
{
  "id": 1, "username": "demo_learner", "display_name": "Alex Rivera", "timezone": "America/New_York",
  "active_course_id": 1, "current_streak": 3, "longest_streak": 5, "last_active_date": "2026-07-17",
  "total_xp": 155, "hearts": 4, "max_hearts": 5,
  "hearts_last_refilled_at": "2026-07-17T19:30:00+00:00", "gems": 50, "daily_xp_goal": 30
}
```
`hearts` reflects lazy regen (computed on read, +1 heart per 30 minutes elapsed since `hearts_last_refilled_at`, capped at `max_hearts`) — no polling needed to see hearts come back. The frontend uses `hearts_last_refilled_at` + the known 30-minute interval to show a "next heart in" countdown on the out-of-hearts modal.

## `GET /api/users/me/stats`

**Response** (`UserStats`):
```json
{
  "total_xp": 155, "current_streak": 3, "longest_streak": 5,
  "skills_completed": 2, "lessons_completed": 5, "achievements_earned": 3,
  "daily_xp_today": 40, "daily_xp_goal": 30
}
```

---

## `GET /api/leaderboard?scope=weekly`

Ranks all users sharing the requester's `active_course_id` by summed `ActivityLog.xp_earned` within the current server-UTC week (Monday start) — documented simplification vs. per-user-timezone weeks.

**Response** (`LeaderboardResponse`):
```json
{
  "scope": "weekly",
  "entries": [
    { "rank": 1, "user_id": 4, "display_name": "Amara O.", "xp": 168, "is_current_user": false },
    { "rank": 5, "user_id": 1, "display_name": "Alex Rivera", "xp": 95, "is_current_user": true }
  ]
}
```

---

## `POST /api/hearts/refill`

Mocked practice-mode refill — instantly tops up to `max_hearts`. Stands in for a real "practice to refill" mini-lesson.

**Response** (`HeartsRefillResponse`): `{ "hearts": 5, "max_hearts": 5, "hearts_last_refilled_at": "2026-07-17T20:00:00" }`

---

## `GET /api/achievements`

**Response**: array of
```json
{ "id": 1, "code": "first_lesson", "title": "First Steps", "description": "...", "icon_slug": "footprints", "earned": true, "earned_at": "2026-07-17T19:58:03" }
```
`earned_at` is `null` when `earned` is `false`.
