# Lingorama — a Duolingo-style learning app

A from-scratch clone of Duolingo's core learning loop: a winding skill tree with lock/unlock progression, five exercise types, hearts/XP/streak gamification, and a leaderboard. Built as a fullstack take-home assignment.

- **Backend**: FastAPI + SQLAlchemy + SQLite
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS

**Live demo:** _not yet deployed — see [Deployment](#deployment) below for the plan and how to run it locally in the meantime._

---

## Setup

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The SQLite DB (`backend/duolingo.db`) and its schema + seed data are created automatically on first startup — no manual migration step. The API is served at `http://localhost:8000`; interactive docs at `http://localhost:8000/docs`.

Run the test suite:

```bash
cd backend && source .venv/bin/activate && pytest -q
```

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

Open `http://localhost:3000`. The backend must be running first (CORS is configured for `localhost:3000` by default via `CORS_ORIGINS`).

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend framework | FastAPI | async-friendly, typed request/response models via Pydantic, free OpenAPI docs |
| ORM | SQLAlchemy 2.0 (typed `Mapped[]` style) | explicit relationships/constraints, no magic |
| Database | SQLite | matches the assignment's literal requirement; fine at this scale |
| Frontend framework | Next.js 16 (App Router) | file-based routing, React Server/Client Components, easy Vercel deploy |
| Styling | Tailwind CSS v4 + CSS variables | CSS variables from day one made dark mode a config flip, not a rewrite |
| Icons | [lucide-react](https://lucide.dev) (MIT) | functional icons; no proprietary/borrowed art |
| Font | [Nunito](https://fonts.google.com/specimen/Nunito) via `next/font/google` | bold/rounded, license-clean stand-in for Duolingo's proprietary typeface |

---

## Architecture

```
backend/
  app/
    models/       SQLAlchemy models (one file per domain: course, user, progress, attempts, activity, achievement)
    schemas/       Pydantic request/response shapes — ExercisePublic never carries an answer
    routers/       FastAPI route handlers, one file per resource
    services/       business logic: answer checking, lock/unlock, streaks, hearts regen, achievements, lesson-completion transaction
    seed.py         idempotent seed script (course, units, skills, lessons, exercises, demo user + progress, leaderboard peers, achievements)
    deps.py         "current user" dependency (see Assumptions)
    main.py         app wiring, CORS, lifespan (create tables + seed on startup)
  tests/            pytest: answer correctness per type, hearts→fail, server-computed XP, idempotent completion, streak simulation

frontend/
  src/
    app/
      (main)/        path, profile, leaderboard, settings — share NavShell (top bar + sidebar/bottom nav)
      lesson/[id]/    full-screen lesson player (own layout, no nav chrome)
    components/
      primitives/     Button, Modal, Toast, ProgressRing, HeartsDisplay, XPBadge, StreakFlame, CrownProgress, Skeleton, Mascot
      path/           winding skill tree, unit banners, skill-start modal
      lesson/          exercise renderers (one component per type), progress bar, feedback bar, complete/out-of-hearts modals
      profile/, leaderboard/, settings/
    lib/              typed api.ts client (+ ApiError), types.ts mirroring the API contract, icon map
    hooks/            useUser (fetch-on-mount + refresh)
```

The **database schema and API contract were designed before any implementation code**, in `docs/API_CONTRACT.md` — both halves were built against that document as ground truth, which is also why the client-facing `ExercisePublic` shape and the server-only `correct_answer` column are cleanly separated from the start rather than retrofitted.

---

## Database schema

```
Course, CourseEnrollment, Unit, Skill, Lesson, Exercise
User, UserSkillProgress, UserLessonProgress
LessonAttempt, ExerciseAttempt   (session state + full answer-level audit trail)
ActivityLog                       (one row per user per day — powers both streaks and the leaderboard)
Achievement, UserAchievement
```

Key design decisions:

- **`Exercise.correct_answer` is a DB-only column.** It is never serialized in any "list exercises" response. The answer-checking service reads it server-side; the `/answers` endpoint only echoes it back for the specific exercise just submitted (matching how Duolingo reveals the right answer after a miss, not upfront).
- **Lock/unlock is a self-referential FK**, `Skill.prerequisite_skill_id`. A skill is `available` once its prerequisite's progress row is `completed` (or it has no prerequisite). `recompute_unlocks` runs after every successful lesson completion and persists the result rather than recomputing on every read.
- **Skill progress is derived from lesson progress**, not tracked independently — crowns/completion are recomputed from the skill's `UserLessonProgress` rows in the same transaction that handles lesson completion, so the two can't drift.
- **`ExerciseAttempt` logs every submission**, not just the final one — a wrong answer requeues the exercise (up to `attempt_number` retries) rather than ending the lesson, matching real Duolingo behavior. `LessonAttempt.xp_earned`/`hearts_lost` are computed from these rows server-side at completion time, never trusted from the client.
- **`ActivityLog` has `UNIQUE(user_id, activity_date)`** — completing multiple lessons in a day upserts one row. Both the streak calculation and the weekly leaderboard read from this table.

Full annotated schema and the "what changed and why" rationale: see [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (the design doc this build followed) and [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

## API overview

Full request/response contract: [docs/API_CONTRACT.md](docs/API_CONTRACT.md). Auto-generated interactive docs: `/docs` on the running backend.

Highlights:
- `GET /api/path` — unit → skill tree with resolved lock/unlock + crowns
- `POST /api/lesson-attempts/{lesson_id}/start` → `.../answers` → `.../complete` — the lesson session lifecycle; `/complete` is **idempotent**, guarded by `LessonAttempt.status` so a double-call (React remount, retry) never double-awards XP
- `GET /api/leaderboard?scope=weekly` — ranked by summed `ActivityLog.xp_earned` for the current server-UTC week, among users sharing the requester's course
- `POST /api/hearts/refill` — mocked practice-mode refill

## Assumptions

- **No real authentication.** A single hardcoded "demo learner" is resolved server-side (`app/deps.py`); there is no login/signup flow, session, or JWT. This is the one simplification explicitly permitted by the assignment brief.
- **Single seeded course** (Spanish). The schema supports multiple courses/enrollments (`Course`, `CourseEnrollment`, `User.active_course_id`) as the natural extension point, but only one is seeded.
- **Gems are mocked** — displayed and seeded with a static value; there's no IAP/shop flow to spend them.
- **Leaderboard weeks use server-UTC boundaries** (Monday start), not per-user-timezone weeks — documented simplification.
- **Streak/"today" logic goes through one function**, `local_today(user)`, using the user's IANA timezone (`America/New_York` for the demo user). A `?simulate_date=` query param on `/complete` (non-production) lets streak increments be tested without waiting real days.
- **Hearts regenerate lazily** (+1 per 30 minutes since `hearts_last_refilled_at`, computed on read) rather than via a background job — appropriate for a 24h-scoped project.
- **Speech recognition, TTS, real IAP/Super, and friends/social features are stubbed/out of scope**, per the assignment's explicit "mock these" list.

## Assets

- **Mascot** (`frontend/src/components/primitives/Mascot.tsx`): an original, hand-built geometric SVG — not a copy of Duolingo's owl. Built from basic shapes (circle, paths) directly in this repo.
- **Icons**: [lucide-react](https://lucide.dev), MIT-licensed.
- **Font**: [Nunito](https://fonts.google.com/specimen/Nunito) (Open Font License), loaded via `next/font/google` — a bold/rounded stand-in for Duolingo's proprietary typeface, not an attempt to source it.
- No Duolingo artwork, icons, or copy were used anywhere in this project.

## Accessibility

Semantic interactive elements throughout (`<button>`, `<nav>`, no `div onClick`); `aria-label` on all icon-only elements (hearts, streak, gems, nav icons); every exercise type — including match-pairs — is fully keyboard/click operable with no drag-only interaction; the feedback bar is `aria-live="polite"` so screen readers announce results; correct/incorrect states always pair an icon + text label, never color alone; visible focus rings (`focus-ring` utility) on all interactive elements.

## Error handling & loading states

Skeleton loaders on the path and lesson screens; a shared `ApiError` type (`frontend/src/lib/api.ts`) surfaced as a dismissible, retryable toast on network/5xx failures; inputs disable and the submit button shows a spinner state during in-flight answer submission; hearts/XP are never updated optimistically — the UI always waits for the server response; a top-level React error boundary with a friendly fallback; explicit empty states (no units yet, empty leaderboard).

## Deployment

**Plan (per the assignment's SQLite-persistence requirement):** Railway, backend service with a persistent volume mounted at the SQLite file path (`DATABASE_PATH` env var already supports this — see `backend/app/db.py`), frontend on Vercel with `NEXT_PUBLIC_API_URL` pointed at the Railway backend URL and `CORS_ORIGINS` on the backend set to the Vercel domain. The seed script is idempotent (`seed_if_empty()` checks for existing rows before inserting), so redeploys won't duplicate content or wipe live progress.

This hasn't been deployed yet — see [Setup](#setup) above to run both halves locally in the meantime.

## Bonus features implemented

- Responsive design (mobile bottom nav / desktop sidebar, verified down to 375px width)
- Dark mode (Light/Dark/System toggle in Settings, backed by CSS variables set up from the start)
- Achievements (5 seeded, criteria-based, checked and awarded server-side on lesson completion)
- A real (seeded, non-trivial) weekly leaderboard with 6 peer users
