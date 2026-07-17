# Duolingo Clone — Implementation Plan (v2)

Assignment: SDE Fullstack — Duolingo Web App clone. Stack: Next.js (TS) frontend, FastAPI backend, SQLite. ~24h estimated effort. Deliverable: public GitHub repo with `frontend/` and `backend/`, README (setup, architecture, schema, API, assumptions), and a deployed demo link.

v2 changes: fixes correct-answer leakage, adds an answer-level audit table, separates lesson progress from skill progress, formally models lock/unlock, fully specifies the answer and completion endpoints (with idempotency), adds a timezone policy for streaks, adds course enrollment, tightens the leaderboard/exercise/answer specs, and adds UI-fidelity, asset-originality, accessibility, error-handling, and deployment-persistence sections that v1 was missing.

---

## What's actually being graded

The rubric lists seven areas — functionality, UI/UX, DB design, API design, code quality, modularity, code understanding — but the assignment doesn't publish a weighting, so treat all seven as things you need a real answer for, not a checklist to satisfice. DB schema and API design are graded as standalone artifacts, independent of whether the app works end to end. And since you're using two different AI tools for frontend/backend, "code understanding" is the one criterion that can't be delegated — you have to actually read both halves.

## Must-have vs. mocked

**Build for real:** skill tree with lock/unlock, 5 exercise types, feedback bar, hearts/XP/streak with persistence, profile page, seeded content, Duolingo-like visual design.

**Stub:** speech recognition, real auth (single default learner, no login flow), IAP/Super, friends/social, multi-language UI (schema supports multiple courses, but seed only one).

**Bonus, in ROI order:** responsive design, dark mode (cheap if CSS variables are set up from the start), achievements, real leaderboard, TTS audio, legendary/timed mode.

---

## Sequencing: schema + API contract first

Design the database schema and API contract before writing app code. You're splitting frontend and backend across two AI tools that won't share context — the contract is the only thing keeping them consistent, and skipping it means a painful integration pass later.

1. Repo skeleton (`frontend/`, `backend/`, root README stub)
2. Database schema (below)
3. API contract → `docs/API_CONTRACT.md`, handed to the frontend AI tool as ground truth
4. Seed content (real JSON/fixture data, written now so the schema gets validated against realistic shapes)
5. Backend implementation
6. Frontend implementation (can start once the contract is written, doesn't need the backend running)
7. Integration + deploy + README

---

## Database Schema (v2)

```
Course            (id, language_code, name, slug)
CourseEnrollment  (id, user_id FK, course_id FK, enrolled_at)              UNIQUE(user_id, course_id)
Unit              (id, course_id FK, order, title, description, color_theme)   UNIQUE(course_id, order)
Skill             (id, unit_id FK, order, title, icon_slug,
                    prerequisite_skill_id FK -> Skill.id, nullable)        UNIQUE(unit_id, order)
Lesson            (id, skill_id FK, order, kind[normal|practice])         UNIQUE(skill_id, order)
Exercise          (id, lesson_id FK, order, type, prompt,
                    payload JSON, correct_answer JSON, xp_value)          UNIQUE(lesson_id, order)

User              (id, username, display_name, timezone,
                    active_course_id FK -> Course, nullable,
                    current_streak, longest_streak, last_active_date,
                    total_xp, hearts, max_hearts, hearts_last_refilled_at,
                    gems, daily_xp_goal)

UserSkillProgress (id, user_id FK, skill_id FK, status[locked|available|completed],
                    crowns, times_completed, last_completed_at)           UNIQUE(user_id, skill_id)
UserLessonProgress(id, user_id FK, lesson_id FK, status[locked|available|completed],
                    best_correct_count, times_completed, last_completed_at) UNIQUE(user_id, lesson_id)

LessonAttempt     (id, user_id FK, lesson_id FK, started_at, completed_at,
                    status[in_progress|completed|failed|abandoned],
                    hearts_lost, xp_earned)
ExerciseAttempt   (id, lesson_attempt_id FK, exercise_id FK, attempt_number,
                    given_answer JSON, is_correct, answered_at, response_time_ms)

ActivityLog       (id, user_id FK, activity_date DATE, xp_earned)         UNIQUE(user_id, activity_date)

Achievement       (id, code, title, description, icon_slug, criteria_type, criteria_value)
UserAchievement   (id, user_id FK, achievement_id FK, earned_at)          UNIQUE(user_id, achievement_id)
```

### What changed and why

**Correct answers are never sent to the client.** `Exercise.correct_answer` is a DB-only column. The API layer has two serializers: `ExercisePublic` (id, order, type, prompt, payload — no answer) used everywhere exercises are listed, and the answer-checking service, which reads `correct_answer` server-side only. The correct answer for a *specific* exercise is revealed in the response to `/answers` only after the learner has submitted for that exercise — matching how real Duolingo shows you the right translation after a miss, without ever exposing the full answer key upfront. For `match_pairs`, the shuffled left/right lists in `payload` are generated per-request; the mapping in `correct_answer` is never serialized.

**Answer-level audit trail.** `LessonAttempt` alone (aggregate counts) can't answer "which exercise did the user get wrong, how many tries did it take, how long did they spend" — all reasonable interview questions. `ExerciseAttempt` logs every submission (not just the final one; `attempt_number` lets you retry a missed exercise within the same lesson, which is how Duolingo actually works — a wrong answer requeues the exercise rather than ending the lesson immediately unless hearts hit zero). `LessonAttempt`'s aggregate counts (`hearts_lost`, correct/incorrect totals used for XP) are *computed from* `ExerciseAttempt` rows server-side at completion time, never trusted from the client.

**Skill progress vs. lesson progress.** A skill contains multiple lessons, so "skill complete" can't be a single flag set by one lesson. `UserLessonProgress` tracks each lesson individually; `UserSkillProgress.status`/`crowns` are derived by aggregating that skill's lesson rows (e.g. crowns = count of lessons completed at least once, capped at the lesson count; skill status flips to `completed` once all its lessons have a completed row). This recomputation happens in the same service call that handles lesson completion.

**Lock/unlock, formally modeled.** `Skill.prerequisite_skill_id` is a self-referential FK. A skill is `available` when `prerequisite_skill_id IS NULL` or the prerequisite skill's `UserSkillProgress.status == 'completed'`; otherwise `locked`. Cross-unit progression is just the last skill of unit N being the prerequisite of the first skill of unit N+1 — no separate mechanism needed. A `recompute_unlocks(user)` service function runs after every lesson completion and flips any newly-eligible skill from `locked` to `available`, persisting the result rather than recomputing it on every read.

**Course enrollment + active course.** Even with one seeded course, `CourseEnrollment` + `User.active_course_id` model "which course(s) is this learner in" and "which one are they currently on" explicitly, rather than assuming a single global course — this is also your natural extension point for the "multiple languages" mocked feature.

**`ActivityLog` uniqueness.** `UNIQUE(user_id, activity_date)` — completing multiple lessons in one day upserts (increments `xp_earned` on) the same row instead of creating duplicates. This table is what both the streak calculation (walk consecutive dates backward from today) and the leaderboard (sum `xp_earned` over a date range) read from.

**Exercise ordering + answer representation, per type:**

| type | `payload` (public) | `correct_answer` (private) | comparison |
|---|---|---|---|
| `multiple_choice` | `{question, options:[{id,text}]}` | `{correct_option_id}` | exact id match |
| `translate_word_bank` | `{source_text, word_bank:[tokens]}` (shuffled) | `{tokens:[ordered]}` | exact sequence match after trim |
| `match_pairs` | `{left:[{id,text}], right:[{id,text}]}` (shuffled) | `{mapping:{left_id: right_id}}` | all pairs must match; pairs can be checked incrementally client-side but the exercise only counts as answered once every pair is submitted correctly |
| `fill_blank` | `{sentence_with_blank, hint?}` | `{text, accepted_alternates:[...]}` | normalize (trim, lowercase) then membership check |
| `type_answer` | `{prompt}` | `{text, accepted_alternates:[...]}` | same normalization; Levenshtein-distance-1 leniency is an optional nice-to-have |

`UNIQUE(lesson_id, order)` is enforced at the DB level and validated by the seed script, so exercise ordering can't silently collide.

---

## API Contract highlights (full spec goes in `docs/API_CONTRACT.md`)

**`POST /api/lesson-attempts/{lesson_id}/start`** → creates a `LessonAttempt(status='in_progress')`, returns the attempt id + the lesson's exercises via `ExercisePublic` (no answers).

**`POST /api/lesson-attempts/{attempt_id}/answers`**
Request: `{exercise_id, answer}` (shape per the table above).
Server validates: attempt belongs to the current user and is `in_progress`; exercise belongs to the attempt's lesson. Normalizes and compares `answer` to the stored `correct_answer`, inserts an `ExerciseAttempt` row (`attempt_number` = prior attempts for this exercise in this session + 1). On incorrect: decrement `User.hearts` (floor 0); if hearts hit 0, set `LessonAttempt.status='failed'` and `completed_at=now` in the same transaction.
Response: `{is_correct, hearts_remaining, correct_answer, lesson_attempt_status, exercises_remaining}` — `correct_answer` is only ever returned for the exercise just answered.

**`POST /api/lesson-attempts/{attempt_id}/complete` — idempotent.**
The original plan's version could award XP twice if the frontend retries, double-clicks, or re-fires the call on a remount — a real risk with React effects. Fix: the endpoint is guarded by `LessonAttempt.status`. If status is already `completed` or `failed`, it returns the previously computed result with no side effects — calling it twice is safe. Only when status is `in_progress` does it: compute correct/incorrect counts and XP from the `ExerciseAttempt` rows (server-computed, never trusted from the request body), update `User.total_xp`, upsert today's `ActivityLog` row, upsert `UserLessonProgress`/`UserSkillProgress`, call `recompute_unlocks`, check achievement criteria, and finally set `status='completed'` — all inside one DB transaction so a crash mid-way can't leave XP awarded without the status flip (which would make the guard useless).

**Streak/timezone policy.** `User.timezone` (IANA string, default `UTC`, set to the seeded user's real timezone for the demo). All "what day is it for this user" logic goes through one function, `local_today(user)`, used consistently for `last_active_date` comparisons and `ActivityLog.activity_date` — comparing a stored date to server UTC "today" without this was the bug in v1. A `?simulate_date=` override param (documented, non-production) lets you test streak increments without waiting real days.

**Leaderboard.** `GET /api/leaderboard?scope=weekly` — ranks users who share the requester's `active_course_id`, by `SUM(ActivityLog.xp_earned)` where `activity_date` falls in the current week (server-UTC week boundary, documented as a simplification rather than per-user-timezone weeks). Seed 5–8 fake users with varied `ActivityLog` history so the ranking is non-trivial, not just the one demo user alone.

**Hearts refill.** `POST /api/hearts/refill` — mocked practice refill, capped at `max_hearts`, updates `hearts_last_refilled_at`.

---

## UI fidelity (concrete, not "make it look nice")

- **Path screen**: vertical winding path with nodes alternating left/center/right offset in a repeating pattern; unit header banner card per unit; skill nodes as circular buttons with an SVG progress ring (`stroke-dasharray`) reflecting crowns; locked nodes greyed with a lock icon; the current/next node gets a pulsing "START" callout.
- **Lesson player**: fixed bottom feedback bar that slides up on answer (green + check for correct, red + x for incorrect, plus text — never color alone, see accessibility); segmented progress bar across the top, one segment per exercise; heart icons in the top bar with a shake/fade on loss.
- **Modals**: centered card; lesson-complete uses a CSS-only celebration (no external asset dependency); out-of-hearts modal shows time-to-next-refill and a "Practice to refill" action.
- **Typography/color**: CSS variables for the palette (green `#58CC02`, blue `#1CB0F6`, gold, red for incorrect); an original bold/rounded font (e.g. Nunito or Baloo 2 from Google Fonts) standing in for Duolingo's proprietary typeface — not an attempt to source their actual font file.

## Asset originality (plagiarism-disqualification risk)

Don't scrape or reuse Duolingo's actual mascot art, icon files, or images — the assignment explicitly disqualifies for this. Use an original, simple SVG mascot (geometric, hand-built, not a copy of Duo the owl), `lucide-react` (MIT-licensed) for functional icons, and document every non-code asset's source/license in a README "Assets" section.

## Accessibility

Semantic HTML (`button`/`nav`, not `div onClick`); `aria-label` on icon-only elements (hearts, streak flame, gems); all exercise interactions operable via keyboard (match-pairs needs a click-to-select fallback, not drag-only); WCAG AA contrast, with correct/incorrect states always paired with icon + text, never color alone; `aria-live="polite"` on the feedback bar so screen readers announce results; visible focus rings.

## Error handling / loading strategy

Skeleton loaders for the path and lesson screens; disabled inputs + spinner during in-flight answer submission; a shared `ApiError` type in the frontend API client, surfaced as a dismissible retry toast on network/5xx failures; no optimistic UI for hearts/XP (correctness is server-validated, so the UI waits for the response rather than guessing); a global error boundary with a friendly fallback; explicit empty states (skill with no lessons yet, single-user leaderboard, etc.).

## Deployment: SQLite persistence

Most free-tier PaaS options wipe local disk on redeploy or restart, which would silently break "progress must persist" on the live demo — worth deciding deliberately rather than discovering at demo time. Recommended: **Railway with a persistent volume mounted at the SQLite file path** — keeps the assignment's literal SQLite requirement, low setup cost. Alternative: **Turso/libSQL** (SQLite-compatible, network-hosted, persistent by default) if volumes are awkward. Document whichever you pick and why in the README. Also: the seed script must be idempotent at startup (only seed if the DB file/tables don't already have rows) so redeploys don't duplicate content or wipe live progress.

---

## Backend Implementation Plan

1. Scaffold `backend/app/` (`models/`, `schemas/`, `routers/`, `services/`, `db.py`), `requirements.txt`, `Base.metadata.create_all` for SQLite (skip Alembic for a 24h project).
2. SQLAlchemy models for every table above, relationships and unique constraints declared explicitly — this is what gets inspected for the DB grade.
3. Seed script: 1 course, one `CourseEnrollment`, 2–3 units, 3–5 skills/unit with `prerequisite_skill_id` chains set, 2–3 lessons/skill, exercises covering all 5 types with correctly-shaped `payload`/`correct_answer`, one demo user with partial `UserLessonProgress`/`UserSkillProgress`/`ActivityLog` history, 5–8 seeded leaderboard users, 3–5 achievements. Idempotent (checks for existing rows first).
4. Read endpoints: `GET /api/path`, `GET /api/skills/{id}/lessons`, `GET /api/lessons/{id}` — all via `ExercisePublic`, no answers.
5. Session endpoints: `start` / `answers` / `complete` as specified above, including the idempotency guard and server-computed XP.
6. Gamification service layer (`services/gamification.py`): `local_today(user)`, streak update, `recompute_unlocks`, hearts regen (lazy, computed off `hearts_last_refilled_at`, no background job needed), daily goal check, achievement checks.
7. `GET /api/users/me`, `GET /api/users/me/stats`, `GET /api/leaderboard`.
8. `POST /api/hearts/refill`.
9. "Auth": dependency resolving a hardcoded default user id, documented as an explicit assumption.
10. CORS for the deployed frontend origin.
11. Tests (pytest): answer correctness per exercise type, hearts reaching 0 fails the attempt, XP computed from `ExerciseAttempt` not client input, completion is idempotent under a double call, streak increments across simulated days via `?simulate_date=`.
12. `/docs` (FastAPI auto docs) as the API overview source for the README.
13. Deploy per the persistence decision above.

## Frontend Implementation Plan (hand this to your other AI tool)

1. Next.js (App Router) + TypeScript + Tailwind. `app/`, `components/`, `lib/api.ts` (typed client matching the contract, including the `ApiError` type), `types/`.
2. Design tokens as CSS variables (palette, font) so dark mode is a variable swap later.
3. Primitives: `Button`, `ProgressRing`, `Modal`, `Toast`, `HeartsDisplay`, `XPBadge`, `StreakFlame`, `CrownProgress`, `Skeleton`.
4. Top bar (streak/XP/hearts/gems) reading `GET /api/users/me`.
5. Path screen from `GET /api/path`: locked/available/completed states, progress rings, unit banners.
6. Skill start modal → lesson player.
7. Lesson player: exercise renderer per type (with keyboard-operable match-pairs), progress bar, feedback bar with icon+text+`aria-live`, heart-loss animation, session state via `start`/`answers`/`complete` calls (completion called exactly once per session, guarded client-side too, e.g. on a `useEffect` with a ref guard, in addition to the server-side idempotency).
8. Lesson-complete modal, out-of-hearts modal.
9. Profile page (stats, streak, achievements grid), Leaderboard page, Settings placeholder.
10. Toasts for streak-up / achievement-unlocked, plus the error-retry toast from the error-handling strategy.
11. Bonus pass: responsive breakpoints, dark mode toggle.
12. Deploy to Vercel, `NEXT_PUBLIC_API_URL` env var.

---

## README checklist

Setup instructions (both halves), tech stack, architecture overview, database schema, API overview, an explicit "Assumptions" section (no-auth simplification, mocked gems, UTC leaderboard weeks, single seeded course, etc.), and an "Assets" section covering originality/licensing of any non-code visual assets.

## Suggested time budget (~24h)

Repo + schema + API contract + seed data: ~4.5h. Backend: ~7.5h. Frontend: ~9h. Integration + deploy (incl. persistence setup): ~2h. README + polish/bonus: ~1h.
