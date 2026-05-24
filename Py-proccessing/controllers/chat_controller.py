"""
Chat Controller
Handles dual-mode AI chat about processed lectures.
"""

from config.settings import DATA_DIR, OPENAI_API_KEY
from services.chat_service import ChatService


def chat_with_lecture(lecture_id, question, mode=None, history=None):
    """Process a chat question about a lecture."""
    lecture_dir = DATA_DIR / lecture_id
    if not lecture_dir.exists():
        return {"error": "not_found"}

    result_path = lecture_dir / "result.json"
    if not result_path.exists():
        return {"error": "not_ready"}

    if not OPENAI_API_KEY:
        return {"error": "no_api_key"}

    handler = ChatService(OPENAI_API_KEY, str(lecture_dir))
    return handler.chat(question, mode, history or [])
