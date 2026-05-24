"""
Process Controller
Orchestrates the 10-step lecture processing pipeline as a background task.
"""

import json
import traceback
from config.settings import DATA_DIR, OPENAI_API_KEY, DEFAULT_LANGUAGES
from services.audio_service import AudioService
from services.visual_service import VisualService
from services.merger_service import MergerService
from services.segmenter_service import SegmenterService
from services.rag_service import RAGService
from services.notes_service import NotesService
from services.translator_service import TranslatorService

# ─── In-memory status tracker (shared across the app) ───────────
processing_status = {}  # lectureId -> { status, progress, message, step }


def update_status(lecture_id, status, progress, message, step=""):
    """Update processing status in memory and on disk."""
    processing_status[lecture_id] = {
        "status": status,
        "progress": progress,
        "message": message,
        "step": step,
    }
    lecture_dir = DATA_DIR / lecture_id
    if lecture_dir.exists():
        try:
            with open(lecture_dir / "processing_status.json", "w") as f:
                json.dump(processing_status[lecture_id], f, indent=2)
        except Exception:
            pass
    print(f"[{lecture_id}] [{progress}%] {status}: {message}")


def get_status(lecture_id):
    """Retrieve processing status from memory or disk."""
    if lecture_id in processing_status:
        return processing_status[lecture_id]

    status_path = DATA_DIR / lecture_id / "processing_status.json"
    if status_path.exists():
        with open(status_path) as f:
            return json.load(f)
    return None


def run_pipeline(lecture_id: str, video_path: str, textbook_id: str, languages: str):
    """Run the full 10-step lecture processing pipeline."""
    lecture_dir = DATA_DIR / lecture_id
    lecture_dir.mkdir(parents=True, exist_ok=True)
    (lecture_dir / "translations").mkdir(exist_ok=True)
    (lecture_dir / "diagrams").mkdir(exist_ok=True)

    api_key = OPENAI_API_KEY
    lang_list = [l.strip() for l in languages.split(",") if l.strip()]

    try:
        # Step 1: Extract Audio
        update_status(lecture_id, "extracting_audio", 5, "Extracting audio from video...", "audio_extraction")
        audio_svc = AudioService(video_path, str(lecture_dir))
        audio_svc.extract_audio()

        # Step 2: Speaker Diarization
        update_status(lecture_id, "diarizing", 15, "Performing speaker diarization...", "diarization")
        diarization = audio_svc.diarize_speakers()

        # Step 3: Identify Instructor
        update_status(lecture_id, "identifying_instructor", 20, "Identifying instructor...", "instructor_id")
        instructor_id = audio_svc.identify_instructor(diarization)

        # Step 4: Transcribe
        update_status(lecture_id, "transcribing", 30, "Transcribing instructor audio...", "transcription")
        transcript = audio_svc.transcribe_instructor(instructor_id, diarization, api_key)
        with open(lecture_dir / "transcript.json", "w", encoding="utf-8") as f:
            json.dump(transcript, f, indent=2, ensure_ascii=False)

        # Step 5: Visual Processing
        update_status(lecture_id, "visual_processing", 40, "Analyzing video frames...", "visual_analysis")
        visual_svc = VisualService(video_path, str(lecture_dir))
        visuals = visual_svc.process()
        with open(lecture_dir / "visuals.json", "w", encoding="utf-8") as f:
            json.dump(visuals, f, indent=2, ensure_ascii=False)

        # Step 6: Merge Content
        update_status(lecture_id, "merging", 50, "Merging transcript and visuals...", "content_merge")
        merger = MergerService()
        merged = merger.merge(transcript, visuals)
        with open(lecture_dir / "merged_content.json", "w", encoding="utf-8") as f:
            json.dump(merged, f, indent=2, ensure_ascii=False)

        # Step 7: Topic Segmentation
        update_status(lecture_id, "segmenting", 60, "Segmenting topics...", "topic_segmentation")
        segmenter = SegmenterService(api_key)
        topics = segmenter.segment(merged)
        with open(lecture_dir / "segmented_topics.json", "w", encoding="utf-8") as f:
            json.dump(topics, f, indent=2, ensure_ascii=False)

        # Step 8: RAG Mapping
        update_status(lecture_id, "mapping", 70, "Mapping to textbook content...", "rag_mapping")
        rag_svc = RAGService(textbook_id)
        mapping = rag_svc.map_topics(topics)
        with open(lecture_dir / "topic_textbook_mapping.json", "w", encoding="utf-8") as f:
            json.dump(mapping, f, indent=2, ensure_ascii=False)

        # Step 9: Generate Notes
        update_status(lecture_id, "generating_notes", 80, "Generating structured notes...", "note_generation")
        notes_svc = NotesService(api_key)
        notes = notes_svc.generate(topics, mapping)
        with open(lecture_dir / "notes.md", "w", encoding="utf-8") as f:
            f.write(notes)

        # Step 10: Translate
        update_status(lecture_id, "translating", 90, "Translating notes...", "translation")
        translator = TranslatorService(api_key)
        translations = translator.translate(notes, lang_list, str(lecture_dir / "translations"))

        # Build result summary
        result = {
            "lecture_id": lecture_id,
            "status": "completed",
            "instructor_speaker_id": instructor_id,
            "speaker_count": diarization.get("speaker_count", 1),
            "topic_count": len(topics.get("topics", [])),
            "diagram_count": len(visuals.get("diagrams", [])),
            "translations": translations,
            "paths": {
                "audio": str(lecture_dir / "audio_raw.wav"),
                "transcript": str(lecture_dir / "transcript.json"),
                "visuals": str(lecture_dir / "visuals.json"),
                "merged": str(lecture_dir / "merged_content.json"),
                "topics": str(lecture_dir / "segmented_topics.json"),
                "mapping": str(lecture_dir / "topic_textbook_mapping.json"),
                "notes": str(lecture_dir / "notes.md"),
            },
        }
        with open(lecture_dir / "result.json", "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2, ensure_ascii=False)

        update_status(lecture_id, "completed", 100, "Processing complete!", "done")

    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f"[PIPELINE ERROR] {lecture_id}: {error_msg}")
        traceback.print_exc()
        update_status(lecture_id, "failed", -1, error_msg, "error")
