"""Idempotent seed script: only inserts rows if the DB is empty, so redeploys
don't duplicate content or wipe live progress.
"""
import random
from datetime import date, datetime, timedelta, timezone

from app.db import SessionLocal, Base, engine
from app.models import (
    Course,
    CourseEnrollment,
    Unit,
    Skill,
    Lesson,
    Exercise,
    User,
    UserSkillProgress,
    UserLessonProgress,
    ActivityLog,
    Achievement,
)

random.seed(42)

# --- content -----------------------------------------------------------

UNITS = [
    {
        "title": "Basics",
        "description": "Greetings, food, and animals",
        "color_theme": "green",
        "skills": [
            {"title": "Greetings", "icon_slug": "hand", "vocab": [
                ("hello", "hola"), ("goodbye", "adiós"), ("please", "por favor"),
                ("thank you", "gracias"), ("yes", "sí"), ("no", "no"),
            ]},
            {"title": "Food", "icon_slug": "utensils", "vocab": [
                ("apple", "manzana"), ("bread", "pan"), ("water", "agua"),
                ("milk", "leche"), ("egg", "huevo"), ("cheese", "queso"),
            ]},
            {"title": "Animals", "icon_slug": "paw-print", "vocab": [
                ("dog", "perro"), ("cat", "gato"), ("bird", "pájaro"),
                ("fish", "pez"), ("horse", "caballo"), ("cow", "vaca"),
            ]},
        ],
    },
    {
        "title": "Everyday Phrases",
        "description": "Family, travel, and colors",
        "color_theme": "blue",
        "skills": [
            {"title": "Family", "icon_slug": "users", "vocab": [
                ("mother", "madre"), ("father", "padre"), ("sister", "hermana"),
                ("brother", "hermano"), ("son", "hijo"), ("daughter", "hija"),
            ]},
            {"title": "Travel", "icon_slug": "plane", "vocab": [
                ("airport", "aeropuerto"), ("hotel", "hotel"), ("train", "tren"),
                ("ticket", "boleto"), ("passport", "pasaporte"), ("map", "mapa"),
            ]},
            {"title": "Colors", "icon_slug": "palette", "vocab": [
                ("red", "rojo"), ("blue", "azul"), ("green", "verde"),
                ("yellow", "amarillo"), ("black", "negro"), ("white", "blanco"),
            ]},
        ],
    },
    {
        "title": "Grammar Basics",
        "description": "Common verbs and question words",
        "color_theme": "gold",
        "skills": [
            {"title": "Verbs", "icon_slug": "zap", "vocab": [
                ("to eat", "comer"), ("to drink", "beber"), ("to run", "correr"),
                ("to sleep", "dormir"), ("to speak", "hablar"), ("to read", "leer"),
            ]},
            {"title": "Questions", "icon_slug": "help-circle", "vocab": [
                ("what", "qué"), ("where", "dónde"), ("when", "cuándo"),
                ("who", "quién"), ("why", "por qué"), ("how", "cómo"),
            ]},
        ],
    },
]

ACHIEVEMENTS = [
    {"code": "first_lesson", "title": "First Steps", "description": "Complete your first lesson.",
     "icon_slug": "footprints", "criteria_type": "lessons_completed", "criteria_value": 1},
    {"code": "streak_3", "title": "On Fire", "description": "Reach a 3-day streak.",
     "icon_slug": "flame", "criteria_type": "streak", "criteria_value": 3},
    {"code": "xp_100", "title": "Century Club", "description": "Earn 100 total XP.",
     "icon_slug": "star", "criteria_type": "total_xp", "criteria_value": 100},
    {"code": "skill_master", "title": "Skill Master", "description": "Complete your first skill.",
     "icon_slug": "award", "criteria_type": "skills_completed", "criteria_value": 1},
    {"code": "xp_500", "title": "Polyglot in Training", "description": "Earn 500 total XP.",
     "icon_slug": "trophy", "criteria_type": "total_xp", "criteria_value": 500},
]

LEADERBOARD_USERS = [
    ("maria_g", "Maria G."), ("wei_l", "Wei L."), ("amara_o", "Amara O."),
    ("diego_r", "Diego R."), ("sofia_t", "Sofia T."), ("liam_k", "Liam K."),
]


# --- exercise builders ---------------------------------------------------

def _distractors(vocab, exclude_es, n):
    pool = [es for _, es in vocab if es != exclude_es]
    random.shuffle(pool)
    return pool[:n]


def build_multiple_choice(order, vocab, i):
    en, es = vocab[i]
    distractors = _distractors(vocab, es, 3)
    options = [{"id": "a", "text": es}] + [
        {"id": chr(ord("b") + j), "text": d} for j, d in enumerate(distractors)
    ]
    random.shuffle(options)
    return Exercise(
        order=order,
        type="multiple_choice",
        prompt=f'Which word means "{en}"?',
        payload={"question": f'Which word means "{en}"?', "options": options},
        correct_answer={"correct_option_id": next(o["id"] for o in options if o["text"] == es)},
        xp_value=10,
    )


def build_translate_word_bank(order, vocab, i):
    en, es = vocab[i]
    tokens = es.split(" ")
    distractor_tokens = [d for pair in _distractors(vocab, es, 2) for d in pair.split(" ")][:3]
    word_bank = tokens + distractor_tokens
    random.shuffle(word_bank)
    return Exercise(
        order=order,
        type="translate_word_bank",
        prompt="Translate this word into Spanish",
        payload={"source_text": en, "word_bank": word_bank},
        correct_answer={"tokens": tokens},
        xp_value=15,
    )


def build_match_pairs(order, vocab, start, count=3):
    pairs = vocab[start:start + count]
    if len(pairs) < 2:
        pairs = vocab[:count]
    left = [{"id": f"l{i}", "text": en} for i, (en, _) in enumerate(pairs)]
    right = [{"id": f"r{i}", "text": es} for i, (_, es) in enumerate(pairs)]
    mapping = {f"l{i}": f"r{i}" for i in range(len(pairs))}
    shuffled_right = right[:]
    random.shuffle(shuffled_right)
    return Exercise(
        order=order,
        type="match_pairs",
        prompt="Match the Spanish words to their English translations",
        payload={"left": left, "right": shuffled_right},
        correct_answer={"mapping": mapping},
        xp_value=20,
    )


def build_fill_blank(order, vocab, i):
    en, es = vocab[i]
    return Exercise(
        order=order,
        type="fill_blank",
        prompt="Fill in the blank",
        payload={"sentence_with_blank": f'"{en}" in Spanish is ___.', "hint": es[0] + "..."},
        correct_answer={"text": es, "accepted_alternates": []},
        xp_value=10,
    )


def build_type_answer(order, vocab, i):
    en, es = vocab[i]
    return Exercise(
        order=order,
        type="type_answer",
        prompt=f'Type the Spanish word for "{en}"',
        payload={"prompt": f'Type the Spanish word for "{en}"'},
        correct_answer={"text": es, "accepted_alternates": []},
        xp_value=15,
    )


BUILDERS = [build_multiple_choice, build_translate_word_bank, build_fill_blank, build_type_answer]


def build_lesson_exercises(vocab, lesson_index):
    """4-5 exercises per lesson, rotating types so every type appears across the seed."""
    half = len(vocab) // 2
    words = vocab[:half] if lesson_index == 0 else vocab[half:]
    exercises = []
    order = 1
    for i in range(len(words)):
        builder = BUILDERS[(i + lesson_index) % len(BUILDERS)]
        exercises.append(builder(order, vocab, vocab.index(words[i])))
        order += 1
    exercises.append(build_match_pairs(order, vocab, 0 if lesson_index == 0 else half))
    return exercises


# --- seeding ---------------------------------------------------------------

def seed_if_empty():
    db = SessionLocal()
    try:
        if db.query(Course).count() > 0:
            return  # already seeded

        course = Course(language_code="es", name="Spanish", slug="spanish")
        db.add(course)
        db.flush()

        prev_last_skill = None
        skill_lookup = {}  # title -> Skill
        for unit_index, unit_data in enumerate(UNITS):
            unit = Unit(
                course_id=course.id,
                order=unit_index + 1,
                title=unit_data["title"],
                description=unit_data["description"],
                color_theme=unit_data["color_theme"],
            )
            db.add(unit)
            db.flush()

            for skill_index, skill_data in enumerate(unit_data["skills"]):
                if skill_index == 0:
                    prerequisite_id = prev_last_skill.id if prev_last_skill else None
                else:
                    prerequisite_id = prev_skill_in_unit.id
                skill = Skill(
                    unit_id=unit.id,
                    order=skill_index + 1,
                    title=skill_data["title"],
                    icon_slug=skill_data["icon_slug"],
                    prerequisite_skill_id=prerequisite_id,
                )
                db.add(skill)
                db.flush()

                for lesson_index in range(2):
                    lesson = Lesson(skill_id=skill.id, order=lesson_index + 1, kind="normal")
                    db.add(lesson)
                    db.flush()
                    for exercise in build_lesson_exercises(skill_data["vocab"], lesson_index):
                        exercise.lesson_id = lesson.id
                        db.add(exercise)

                prev_skill_in_unit = skill
                skill_lookup[skill_data["title"]] = skill

            prev_last_skill = prev_skill_in_unit

        for a in ACHIEVEMENTS:
            db.add(Achievement(**a))

        db.flush()

        # --- demo user with partial progress ---
        demo = User(
            username="demo_learner",
            display_name="Alex Rivera",
            timezone="America/New_York",
            active_course_id=course.id,
            current_streak=3,
            longest_streak=5,
            last_active_date=date.today(),
            total_xp=95,
            hearts=4,
            max_hearts=5,
            gems=50,
            daily_xp_goal=30,
        )
        db.add(demo)
        db.flush()
        db.add(CourseEnrollment(user_id=demo.id, course_id=course.id))

        greetings = skill_lookup["Greetings"]
        food = skill_lookup["Food"]

        db.add(UserSkillProgress(user_id=demo.id, skill_id=greetings.id, status="completed",
                                  crowns=2, times_completed=1, last_completed_at=datetime.now(timezone.utc)))
        for lesson in greetings.lessons:
            db.add(UserLessonProgress(user_id=demo.id, lesson_id=lesson.id, status="completed",
                                       best_correct_count=len(lesson.exercises), times_completed=1,
                                       last_completed_at=datetime.now(timezone.utc)))

        db.add(UserSkillProgress(user_id=demo.id, skill_id=food.id, status="available", crowns=1))
        food_lessons = food.lessons
        db.add(UserLessonProgress(user_id=demo.id, lesson_id=food_lessons[0].id, status="completed",
                                   best_correct_count=len(food_lessons[0].exercises), times_completed=1,
                                   last_completed_at=datetime.now(timezone.utc)))
        db.add(UserLessonProgress(user_id=demo.id, lesson_id=food_lessons[1].id, status="available"))

        for days_ago, xp in [(0, 20), (1, 35), (2, 40)]:
            db.add(ActivityLog(
                user_id=demo.id,
                activity_date=date.today() - timedelta(days=days_ago),
                xp_earned=xp,
            ))

        # --- leaderboard peers ---
        for username, display_name in LEADERBOARD_USERS:
            peer = User(
                username=username,
                display_name=display_name,
                active_course_id=course.id,
                total_xp=random.randint(50, 400),
            )
            db.add(peer)
            db.flush()
            db.add(CourseEnrollment(user_id=peer.id, course_id=course.id))
            for days_ago in range(0, 7):
                if random.random() < 0.7:
                    db.add(ActivityLog(
                        user_id=peer.id,
                        activity_date=date.today() - timedelta(days=days_ago),
                        xp_earned=random.randint(5, 60),
                    ))

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    seed_if_empty()
    print("Seed complete.")
