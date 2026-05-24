"""
Centralized configuration for the AI Classroom Processing Server.
All paths, environment variables, and constants are defined here.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from project root
load_dotenv(Path(__file__).parent.parent / ".env")

# ─── Directory Paths ─────────────────────────────────────────────
BASE_DIR = Path(__file__).parent.parent                   # Py-proccessing/
RAG_DATA_DIR = BASE_DIR / "rag_data"                      # Py-proccessing/rag_data/
DATA_DIR = BASE_DIR / "data" / "lectures"                 # Py-proccessing/data/lectures/
TOOLS_DIR = BASE_DIR / "tools"                            # Py-proccessing/tools/

# Ensure critical directories exist
DATA_DIR.mkdir(parents=True, exist_ok=True)
RAG_DATA_DIR.mkdir(parents=True, exist_ok=True)

# ─── Environment Variables ───────────────────────────────────────
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
PORT = int(os.getenv("PORT", "8000"))

# ─── RAG Paths ───────────────────────────────────────────────────
VECTOR_STORE_PATH = RAG_DATA_DIR / "vector_store.pkl"
KNOWLEDGE_BASE_PATH = RAG_DATA_DIR / "knowledge_base.json"
DIAGRAM_STORE_PATH = RAG_DATA_DIR / "diagram_store.pkl"
BOOKS_DIR = RAG_DATA_DIR / "books"
DIAGRAMS_DATASET_DIR = RAG_DATA_DIR / "diagrams_dataset"

# ─── AI Model Names ─────────────────────────────────────────────
BI_ENCODER_MODEL = "all-MiniLM-L6-v2"
CROSS_ENCODER_MODEL = "cross-encoder/ms-marco-MiniLM-L-6-v2"
OPENAI_CHAT_MODEL = "gpt-4o-mini"
OPENAI_WHISPER_MODEL = "whisper-1"

# ─── Processing Defaults ────────────────────────────────────────
DEFAULT_LANGUAGES = "hindi,tamil,telugu,kannada,marathi"
FRAME_INTERVAL_SECONDS = 3
MAX_CONTENT_LENGTH = 30000
MAX_TRANSLATION_CHUNK = 12000
