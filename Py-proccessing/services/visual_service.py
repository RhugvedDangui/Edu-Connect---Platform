"""
Visual Service
- Extracts frames from video at intervals
- Detects scene changes (slide/board transitions)
- Performs OCR on frames via EasyOCR
- Detects diagrams (flowcharts, graphs, tables)
"""

import os
import cv2
import numpy as np
from datetime import timedelta

# Try to import OCR libraries
try:
    import easyocr
    OCR_ENGINE = "easyocr"
except ImportError:
    try:
        import pytesseract
        OCR_ENGINE = "tesseract"
    except ImportError:
        OCR_ENGINE = None


class VisualService:
    def __init__(self, video_path, output_dir, frame_interval=3):
        self.video_path = video_path
        self.output_dir = output_dir
        self.diagrams_dir = os.path.join(output_dir, "diagrams")
        self.frame_interval = frame_interval
        os.makedirs(self.diagrams_dir, exist_ok=True)

        self.reader = None
        self._ocr_initialized = False

    def _get_ocr_reader(self):
        """Lazy-load OCR reader on first use."""
        if not self._ocr_initialized:
            self._ocr_initialized = True
            if OCR_ENGINE == "easyocr":
                print("[VISUAL] Initializing EasyOCR reader...")
                try:
                    self.reader = easyocr.Reader(["en"], gpu=False, verbose=False)
                    print("[VISUAL] EasyOCR reader ready")
                except Exception as e:
                    print(f"[VISUAL] EasyOCR init failed: {e}, falling back to no OCR")
                    self.reader = None
        return self.reader

    def _extract_text_from_frame(self, frame):
        if OCR_ENGINE == "easyocr":
            reader = self._get_ocr_reader()
            if reader:
                results = reader.readtext(frame, detail=0)
                return " ".join(results).strip()
        elif OCR_ENGINE == "tesseract":
            import pytesseract
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            return pytesseract.image_to_string(gray).strip()
        return ""

    def _detect_scene_change(self, frame1, frame2, threshold=30.0):
        if frame1 is None or frame2 is None:
            return True
        gray1 = cv2.resize(cv2.cvtColor(frame1, cv2.COLOR_BGR2GRAY), (320, 240))
        gray2 = cv2.resize(cv2.cvtColor(frame2, cv2.COLOR_BGR2GRAY), (320, 240))
        return bool(np.mean(cv2.absdiff(gray1, gray2)) > threshold)

    def _detect_diagram(self, frame):
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 50, 150)
        contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)

        h, w = frame.shape[:2]
        min_area = (h * w) * 0.005
        significant = [c for c in contours if cv2.contourArea(c) > min_area]
        if len(significant) < 3:
            return None

        rectangles = circles = lines_count = 0
        for cnt in significant:
            peri = cv2.arcLength(cnt, True)
            approx = cv2.approxPolyDP(cnt, 0.04 * peri, True)
            if len(approx) == 4:
                rectangles += 1
            elif len(approx) > 6:
                circularity = 4 * np.pi * cv2.contourArea(cnt) / (peri * peri)
                if circularity > 0.7:
                    circles += 1
            elif len(approx) == 2:
                lines_count += 1

        diagram_type = None
        if rectangles >= 3 and lines_count >= 2:
            diagram_type = "flowchart"
        elif rectangles >= 4 and lines_count < 2:
            diagram_type = "table"
        elif circles >= 3:
            diagram_type = "graph"
        elif rectangles >= 2:
            diagram_type = "hierarchy"
        elif lines_count >= 5:
            diagram_type = "process_diagram"

        if diagram_type:
            labels = []
            if OCR_ENGINE:
                text = self._extract_text_from_frame(frame)
                labels = [t.strip() for t in text.split("\n") if t.strip() and len(t.strip()) > 2]
            return {
                "diagram_type": diagram_type,
                "labels": labels[:20],
                "structure": f"{rectangles} rectangles, {circles} circles, {lines_count} lines",
                "shape_count": len(significant),
            }
        return None

    def _detect_text_heavy_frame(self, frame):
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        binary = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                        cv2.THRESH_BINARY_INV, 11, 2)
        return bool(np.sum(binary > 0) / binary.size > 0.05)

    def _is_similar_text(self, text1, text2, threshold=0.8):
        if not text1 or not text2:
            return False
        words1, words2 = set(text1.lower().split()), set(text2.lower().split())
        if not words1 or not words2:
            return False
        return len(words1 & words2) / max(len(words1), len(words2)) > threshold

    # ── main processing ──────────────────────────────────────────

    def process(self):
        """Run full visual analysis pipeline on the video."""
        cap = cv2.VideoCapture(self.video_path)
        if not cap.isOpened():
            raise RuntimeError(f"Cannot open video: {self.video_path}")

        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = total_frames / fps if fps > 0 else 0
        frame_skip = int(fps * self.frame_interval)

        print(f"[VISUAL] Video: {duration:.1f}s, {fps:.1f}fps, extracting every {self.frame_interval}s")

        frames_data, diagrams_data = [], []
        prev_frame, prev_text = None, ""
        frame_idx = saved_count = 0

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            if frame_idx % frame_skip == 0:
                timestamp = frame_idx / fps
                timestamp_str = str(timedelta(seconds=int(timestamp)))
                is_new_scene = self._detect_scene_change(prev_frame, frame)

                if is_new_scene or saved_count == 0:
                    text = self._extract_text_from_frame(frame) if OCR_ENGINE else ""
                    if text and self._is_similar_text(text, prev_text):
                        frame_idx += 1
                        continue

                    frame_filename = f"frame_{saved_count:04d}_{timestamp_str.replace(':', '-')}.jpg"
                    frame_path = os.path.join(self.diagrams_dir, frame_filename)
                    cv2.imwrite(frame_path, frame)

                    frame_info = {
                        "frame_number": saved_count,
                        "timestamp": f"{timestamp:.2f}",
                        "timestamp_display": timestamp_str,
                        "path": frame_path,
                        "text": text,
                        "is_scene_change": bool(is_new_scene),
                        "is_text_heavy": bool(self._detect_text_heavy_frame(frame)),
                    }

                    diagram = self._detect_diagram(frame)
                    if diagram:
                        diagram_info = {
                            "timestamp": f"{timestamp:.2f}",
                            "timestamp_display": timestamp_str,
                            "diagram_type": diagram["diagram_type"],
                            "labels": diagram["labels"],
                            "structure": diagram["structure"],
                            "description": f"{diagram['diagram_type']} with {diagram['shape_count']} shapes",
                            "frame_path": frame_path,
                        }
                        diagrams_data.append(diagram_info)
                        frame_info["has_diagram"] = True
                        frame_info["diagram_type"] = diagram["diagram_type"]

                    frames_data.append(frame_info)
                    prev_text = text
                    saved_count += 1

                prev_frame = frame.copy()
            frame_idx += 1

        cap.release()
        result = {
            "video_duration": f"{duration:.2f}",
            "total_frames_analyzed": saved_count,
            "frames": frames_data,
            "diagrams": diagrams_data,
        }
        print(f"[VISUAL] Processed {saved_count} frames, found {len(diagrams_data)} diagrams")
        return result
