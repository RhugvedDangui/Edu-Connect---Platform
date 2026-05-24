"""
AI Classroom Knowledge Intelligence System - Python Processing Server
MVC-structured FastAPI server that handles all lecture processing.
Node.js backend communicates with this via HTTP API calls.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.settings import PORT, DATA_DIR
from routes.process_routes import router as process_router
from routes.lecture_routes import router as lecture_router
from routes.chat_routes import router as chat_router

# Ensure data directory exists at startup
DATA_DIR.mkdir(parents=True, exist_ok=True)

# ─── FastAPI App ─────────────────────────────────────────────────
app = FastAPI(
    title="AI Classroom Processing Server",
    description="Processes lecture videos: audio extraction, transcription, visual analysis, topic segmentation, RAG mapping, notes, translations, and chat.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Register Routes ────────────────────────────────────────────
app.include_router(process_router)
app.include_router(lecture_router)
app.include_router(chat_router)


# ─── Health / Root ───────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "service": "AI Classroom Processing Server",
        "version": "2.0.0",
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


# ─── Entry Point ────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=PORT, reload=True)
