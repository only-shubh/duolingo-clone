from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Course, Unit, Skill, Lesson, User
from app.schemas.path import PathResponse, UnitNode, SkillNode, SkillLessonsResponse, LessonSummary
from app.schemas.lesson import LessonDetail
from app.services.serialize import serialize_exercise_public
from app.services.progress import (
    get_or_create_skill_progress,
    get_or_create_lesson_progress,
    recompute_unlocks,
)

router = APIRouter(prefix="/api", tags=["path"])


@router.get("/path", response_model=PathResponse)
def get_path(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not user.active_course_id:
        raise HTTPException(status_code=400, detail="User has no active course")

    recompute_unlocks(db, user)
    db.commit()

    course = db.get(Course, user.active_course_id)
    units = db.scalars(
        select(Unit).where(Unit.course_id == course.id).order_by(Unit.order)
    ).all()

    unit_nodes = []
    for unit in units:
        skill_nodes = []
        for skill in unit.skills:
            sp = get_or_create_skill_progress(db, user, skill)
            skill_nodes.append(
                SkillNode(
                    id=skill.id,
                    order=skill.order,
                    title=skill.title,
                    icon_slug=skill.icon_slug,
                    status=sp.status,
                    crowns=sp.crowns,
                    lesson_count=len(skill.lessons),
                )
            )
        unit_nodes.append(
            UnitNode(
                id=unit.id,
                order=unit.order,
                title=unit.title,
                description=unit.description,
                color_theme=unit.color_theme,
                skills=skill_nodes,
            )
        )
    db.commit()

    return PathResponse(course_id=course.id, course_name=course.name, units=unit_nodes)


@router.get("/skills/{skill_id}/lessons", response_model=SkillLessonsResponse)
def get_skill_lessons(skill_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    skill = db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    skill_progress = get_or_create_skill_progress(db, user, skill)
    lessons = []
    for lesson in skill.lessons:
        lp = get_or_create_lesson_progress(db, user, lesson, skill_progress)
        lessons.append(
            LessonSummary(
                id=lesson.id,
                order=lesson.order,
                kind=lesson.kind,
                status=lp.status,
                best_correct_count=lp.best_correct_count,
            )
        )
    db.commit()
    return SkillLessonsResponse(skill_id=skill.id, skill_title=skill.title, lessons=lessons)


@router.get("/lessons/{lesson_id}", response_model=LessonDetail)
def get_lesson(lesson_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    lesson = db.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    exercises = [serialize_exercise_public(e) for e in lesson.exercises]
    return LessonDetail(id=lesson.id, skill_id=lesson.skill_id, order=lesson.order, kind=lesson.kind, exercises=exercises)
