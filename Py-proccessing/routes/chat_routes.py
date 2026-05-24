"""
Chat Routes
- POST /api/lectures/{id}/chat
"""

from fastapi import APIRouter, HTTPException
from models.schemas import ChatRequest
from controllers import chat_controller as cc

router = APIRouter()


@router.post("/api/lectures/{lecture_id}/chat")
async def chat(lecture_id: str, body: ChatRequest):
    result = cc.chat_with_lecture(lecture_id, body.message, body.mode)

    if result.get("error") == "not_found":
        raise HTTPException(status_code=404, detail="Lecture data not found")
    if result.get("error") == "not_ready":
        raise HTTPException(status_code=400, detail="Lecture processing not complete")
    if result.get("error") == "no_api_key":
        raise HTTPException(status_code=500, detail="OpenAI API key not configured")
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    return {"success": True, "data": result}
