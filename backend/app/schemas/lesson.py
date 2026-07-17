from pydantic import BaseModel

from app.schemas.exercise import ExercisePublic


class LessonDetail(BaseModel):
    id: int
    skill_id: int
    order: int
    kind: str
    exercises: list[ExercisePublic]
