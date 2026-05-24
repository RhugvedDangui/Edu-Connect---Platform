"""
Lecture Controller
Handles retrieval of processed lecture data — notes, transcript, topics,
translations, data files, results, and deletion.
"""

import json
import shutil
from config.settings import DATA_DIR
from controllers.process_controller import processing_status


def get_result(lecture_id):
    """Get the final processing result."""
    result_path = DATA_DIR / lecture_id / "result.json"
    if not result_path.exists():
        return None
    with open(result_path, encoding="utf-8") as f:
        return json.load(f)


def get_notes(lecture_id):
    """Get generated lecture notes."""
    notes_path = DATA_DIR / lecture_id / "notes.md"
    if not notes_path.exists():
        return None
    return {
        "lectureId": lecture_id,
        "notes": notes_path.read_text(encoding="utf-8"),
        "format": "markdown",
    }


def get_transcript(lecture_id):
    """Get lecture transcript."""
    transcript_path = DATA_DIR / lecture_id / "transcript.json"
    if not transcript_path.exists():
        return None
    with open(transcript_path, encoding="utf-8") as f:
        return json.load(f)


def get_topics(lecture_id):
    """Get segmented topics."""
    topics_path = DATA_DIR / lecture_id / "segmented_topics.json"
    if not topics_path.exists():
        return None
    with open(topics_path, encoding="utf-8") as f:
        return json.load(f)


def get_translation(lecture_id, language):
    """Get translated notes for a specific language."""
    translation_path = DATA_DIR / lecture_id / "translations" / f"{language}.md"
    if not translation_path.exists():
        return None
    return {
        "lectureId": lecture_id,
        "language": language,
        "notes": translation_path.read_text(encoding="utf-8"),
        "format": "markdown",
    }


ALLOWED_DATA_FILES = [
    "visuals.json",
    "merged_content.json",
    "diarization.json",
    "topic_textbook_mapping.json",
    "transcript_clean.txt",
]


def get_data_file(lecture_id, filename):
    """Get lecture data files (visuals, merged content, etc.)."""
    if filename not in ALLOWED_DATA_FILES:
        return "not_allowed"

    file_path = DATA_DIR / lecture_id / filename
    if not file_path.exists():
        return None

    content = file_path.read_text(encoding="utf-8")
    if filename.endswith(".json"):
        return json.loads(content)
    return content


def delete_lecture(lecture_id):
    """Delete lecture data."""
    lecture_dir = DATA_DIR / lecture_id
    if lecture_dir.exists():
        shutil.rmtree(lecture_dir, ignore_errors=True)

    if lecture_id in processing_status:
        del processing_status[lecture_id]

    return True
