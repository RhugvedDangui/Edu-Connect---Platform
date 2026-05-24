"""
Pydantic request/response models (schemas) for the API.
"""

from pydantic import BaseModel
from typing import Optional, List


class ProcessRequest(BaseModel):
    """Request body for starting lecture processing."""
    lectureId: str
    videoPath: str
    textbookId: Optional[str] = ""
    languages: Optional[str] = "hindi,tamil,telugu,kannada,marathi"


class ChatRequest(BaseModel):
    """Request body for chat endpoint."""
    question: str
    mode: Optional[str] = None
    history: Optional[list] = []


class StatusResponse(BaseModel):
    """Response model for processing status."""
    lectureId: str
    status: str
    progress: int
    message: str
    step: Optional[str] = None
