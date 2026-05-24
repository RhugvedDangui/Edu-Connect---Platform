"""
Process Routes
- POST /api/process       — Start processing a lecture video
- GET  /api/status/{id}   — Get processing status
"""

import os
from fastapi import APIRouter, HTTPException, BackgroundTasks
from models.schemas import ProcessRequest
from config.settings import DATA_DIR, DEFAULT_LANGUAGES
from controllers.process_controller import (
    processing_status, update_status, get_status, run_pipeline
)

router = APIRouter()


@router.post("/api/process")
def start_processing(request: ProcessRequest, background_tasks: BackgroundTasks):
    """Start processing a lecture video in the background."""
    lecture_id = request.lectureId
    video_path = request.videoPath

    if not os.path.exists(video_path):
        raise HTTPException(status_code=400, detail=f"Video file not found: {video_path}")

    if lecture_id in processing_status and processing_status[lecture_id].get("status") not in ("completed", "failed"):
        raise HTTPException(status_code=409, detail="This lecture is already being processed")

    lecture_dir = DATA_DIR / lecture_id
    lecture_dir.mkdir(parents=True, exist_ok=True)
    update_status(lecture_id, "queued", 0, "Processing queued...")

    background_tasks.add_task(
        run_pipeline,
        lecture_id,
        video_path,
        request.textbookId or "",
        request.languages or DEFAULT_LANGUAGES,
    )

    return {"success": True, "message": "Processing started", "lectureId": lecture_id}


@router.get("/api/status/{lecture_id}")
def get_processing_status(lecture_id: str):
    """Get processing status of a lecture."""
    data = get_status(lecture_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Lecture not found")
    return {"success": True, "data": data}
