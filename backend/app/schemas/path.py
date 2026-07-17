from pydantic import BaseModel


class SkillNode(BaseModel):
    id: int
    order: int
    title: str
    icon_slug: str
    status: str  # locked|available|completed
    crowns: int
    lesson_count: int


class UnitNode(BaseModel):
    id: int
    order: int
    title: str
    description: str
    color_theme: str
    skills: list[SkillNode]


class PathResponse(BaseModel):
    course_id: int
    course_name: str
    units: list[UnitNode]


class LessonSummary(BaseModel):
    id: int
    order: int
    kind: str
    status: str
    best_correct_count: int

    model_config = {"from_attributes": True}


class SkillLessonsResponse(BaseModel):
    skill_id: int
    skill_title: str
    lessons: list[LessonSummary]
