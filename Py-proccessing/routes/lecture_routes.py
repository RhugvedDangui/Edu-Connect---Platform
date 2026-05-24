"""
Lecture Routes
- GET    /api/lectures/{id}/result
- GET    /api/lectures/{id}/notes
- GET    /api/lectures/{id}/transcript
- GET    /api/lectures/{id}/topics
- GET    /api/lectures/{id}/translations/{language}
- GET    /api/lectures/{id}/data/{filename}
- DELETE /api/lectures/{id}
"""

from fastapi import APIRouter, HTTPException
from controllers import lecture_controller as lc

router = APIRouter()


@router.get("/api/lectures/{lecture_id}/result")
def result(lecture_id: str):
    data = lc.get_result(lecture_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Result not found")
    return {"success": True, "data": data}


@router.get("/api/lectures/{lecture_id}/notes")
def notes(lecture_id: str):
    data = lc.get_notes(lecture_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Notes not found")
    return {"success": True, "data": data}


@router.get("/api/lectures/{lecture_id}/transcript")
def transcript(lecture_id: str):
    data = lc.get_transcript(lecture_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Transcript not found")
    return {"success": True, "data": data}


@router.get("/api/lectures/{lecture_id}/topics")
def topics(lecture_id: str):
    data = lc.get_topics(lecture_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Topics not found")
    return {"success": True, "data": data}


@router.get("/api/lectures/{lecture_id}/translations/{language}")
def translation(lecture_id: str, language: str):
    data = lc.get_translation(lecture_id, language)
    if data is None:
        raise HTTPException(status_code=404, detail=f"Translation for {language} not found")
    return {"success": True, "data": data}


@router.get("/api/lectures/{lecture_id}/data/{filename}")
def data_file(lecture_id: str, filename: str):
    data = lc.get_data_file(lecture_id, filename)
    if data == "not_allowed":
        raise HTTPException(status_code=400, detail="File not allowed")
    if data is None:
        raise HTTPException(status_code=404, detail="File not found")
    return {"success": True, "data": data}


@router.delete("/api/lectures/{lecture_id}")
def delete(lecture_id: str):
    lc.delete_lecture(lecture_id)
    return {"success": True, "message": "Lecture data deleted"}
