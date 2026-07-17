from pydantic import BaseModel


class ExercisePublic(BaseModel):
    """Exercise shape sent to the client. Never includes `correct_answer`."""

    id: int
    order: int
    type: str
    prompt: str
    payload: dict

    model_config = {"from_attributes": True}
