from pydantic import BaseModel


class ErrorResponse(BaseModel):
    """Shape matching the frontend's shared ApiError type."""

    error: str
    detail: str | None = None
