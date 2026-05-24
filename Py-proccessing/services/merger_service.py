"""
Content Merger Service
Merges transcript and visual data into a unified timeline.
"""


class MergerService:
    def merge(self, transcript, visuals):
        """
        Merge transcript segments with visual frame data,
        aligned by timestamps into a unified timeline.
        """
        timeline = []

        # Speech segments
        for seg in transcript.get("segments", []):
            timeline.append({
                "type": "speech",
                "start_time": float(seg["start_time"]),
                "end_time": float(seg["end_time"]),
                "text": seg["text"],
                "source": "transcript",
            })

        # Visual OCR text
        for frame in visuals.get("frames", []):
            if frame.get("text", "").strip():
                ts = float(frame["timestamp"])
                timeline.append({
                    "type": "visual_text",
                    "start_time": ts,
                    "end_time": ts + 3.0,
                    "text": frame["text"],
                    "source": "visual_ocr",
                    "is_text_heavy": frame.get("is_text_heavy", False),
                    "frame_path": frame.get("path", ""),
                })

        # Diagram detections
        for diagram in visuals.get("diagrams", []):
            ts = float(diagram["timestamp"])
            desc_parts = [
                f"[{diagram['diagram_type'].upper()}]",
                diagram.get("description", ""),
            ]
            if diagram.get("labels"):
                desc_parts.append(f"Labels: {', '.join(diagram['labels'][:10])}")

            timeline.append({
                "type": "diagram",
                "start_time": ts,
                "end_time": ts + 5.0,
                "text": " | ".join(desc_parts),
                "source": "visual_diagram",
                "diagram_type": diagram["diagram_type"],
                "labels": diagram.get("labels", []),
                "frame_path": diagram.get("frame_path", ""),
            })

        timeline.sort(key=lambda x: x["start_time"])

        return {
            "lecture_id": transcript.get("lecture_id", ""),
            "total_speech_segments": len(transcript.get("segments", [])),
            "total_visual_frames": len(visuals.get("frames", [])),
            "total_diagrams": len(visuals.get("diagrams", [])),
            "timeline": timeline,
            "full_transcript": " ".join(
                seg["text"] for seg in transcript.get("segments", [])
            ),
            "all_visual_text": " ".join(
                frame["text"] for frame in visuals.get("frames", [])
                if frame.get("text", "").strip()
            ),
        }
