"""
Audio Service
- Extracts audio from video using FFmpeg
- Performs energy-based speaker diarization
- Identifies instructor speaker
- Transcribes instructor-only segments using OpenAI Whisper API
"""

import os
import json
import subprocess
import wave
import struct
import math
from collections import defaultdict
from openai import OpenAI


class AudioService:
    def __init__(self, video_path, output_dir):
        self.video_path = video_path
        self.output_dir = output_dir
        self.audio_path = os.path.join(output_dir, "audio_raw.wav")
        self.segments_cache = None

    def extract_audio(self):
        """Extract audio from video as WAV using FFmpeg."""
        cmd = [
            "ffmpeg", "-nostdin",
            "-i", self.video_path,
            "-vn", "-acodec", "pcm_s16le",
            "-ar", "16000", "-ac", "1",
            "-y", self.audio_path,
        ]
        print(f"[AUDIO] Running FFmpeg: {' '.join(cmd)}")
        result = subprocess.run(
            cmd,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=600,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
        )
        if result.returncode != 0:
            stderr_text = result.stderr.decode("utf-8", errors="replace")
            raise RuntimeError(f"FFmpeg failed: {stderr_text[-1000:]}")

        if not os.path.exists(self.audio_path):
            raise FileNotFoundError("Audio extraction failed - file not created")

        print(f"[AUDIO] Extracted audio to {self.audio_path}")
        return self.audio_path

    # ── internal helpers ─────────────────────────────────────────

    def _get_audio_duration(self):
        try:
            with wave.open(self.audio_path, "r") as wf:
                return wf.getnframes() / float(wf.getframerate())
        except Exception:
            cmd = [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                self.audio_path,
            ]
            result = subprocess.run(
                cmd, stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            )
            return float(result.stdout.decode("utf-8", errors="replace").strip())

    def _get_audio_energy(self, start_sec, end_sec):
        try:
            with wave.open(self.audio_path, "r") as wf:
                rate = wf.getframerate()
                start_frame = int(start_sec * rate)
                end_frame = int(end_sec * rate)
                wf.setpos(start_frame)
                n_frames = min(end_frame - start_frame, wf.getnframes() - start_frame)
                if n_frames <= 0:
                    return 0.0
                data = wf.readframes(n_frames)
                samples = struct.unpack(f"<{n_frames}h", data)
                return math.sqrt(sum(s ** 2 for s in samples) / len(samples)) if samples else 0
        except Exception:
            return 1.0

    # ── diarization ──────────────────────────────────────────────

    def diarize_speakers(self):
        """Energy-based speaker diarization."""
        duration = self._get_audio_duration()
        segment_length = 3.0

        energies = []
        t = 0.0
        while t < duration:
            end = min(t + segment_length, duration)
            energies.append((t, end, self._get_audio_energy(t, end)))
            t += segment_length

        if not energies:
            return {"segments": [], "speaker_count": 1}

        max_energy = max(e[2] for e in energies) or 1
        silence_threshold = max_energy * 0.05
        speaker_segments = []

        for start, end, energy in energies:
            if energy < silence_threshold:
                continue
            speaker = "Speaker_1" if energy > max_energy * 0.3 else "Speaker_2"
            if speaker_segments and speaker_segments[-1]["speaker"] == speaker:
                speaker_segments[-1]["end"] = f"{end:.2f}"
            else:
                speaker_segments.append({"start": f"{start:.2f}", "end": f"{end:.2f}", "speaker": speaker})

        unique_speakers = set(seg["speaker"] for seg in speaker_segments)
        result = {"segments": speaker_segments, "speaker_count": len(unique_speakers), "duration": duration}

        with open(os.path.join(self.output_dir, "diarization.json"), "w") as f:
            json.dump(result, f, indent=2)

        self.segments_cache = result
        print(f"[DIARIZE] Found {len(unique_speakers)} speakers, {len(speaker_segments)} segments")
        return result

    # ── instructor identification ────────────────────────────────

    def identify_instructor(self, diarization_result):
        """Identify instructor by longest total speaking duration."""
        segments = diarization_result["segments"]
        speaker_stats = defaultdict(lambda: {"total_duration": 0, "segment_count": 0})

        for seg in segments:
            duration = float(seg["end"]) - float(seg["start"])
            speaker_stats[seg["speaker"]]["total_duration"] += duration
            speaker_stats[seg["speaker"]]["segment_count"] += 1

        instructor = max(speaker_stats, key=lambda s: speaker_stats[s]["total_duration"])

        with open(os.path.join(self.output_dir, "instructor_id.txt"), "w") as f:
            f.write(instructor)

        print(f"[INSTRUCTOR] Identified as {instructor} "
              f"(duration: {speaker_stats[instructor]['total_duration']:.1f}s, "
              f"segments: {speaker_stats[instructor]['segment_count']})")
        return instructor

    # ── transcription ────────────────────────────────────────────

    def transcribe_instructor(self, instructor_id, diarization_result, api_key):
        """Transcribe only instructor segments via OpenAI Whisper API."""
        segments = diarization_result["segments"]
        instructor_segments = [s for s in segments if s["speaker"] == instructor_id]

        if not instructor_segments:
            return {"lecture_id": "", "segments": []}

        client = OpenAI(api_key=api_key)
        transcript_segments = []

        # Merge close instructor segments
        merged = []
        for seg in instructor_segments:
            if merged and (float(seg["start"]) - float(merged[-1]["end"])) < 2.0:
                merged[-1]["end"] = seg["end"]
            else:
                merged.append(dict(seg))

        for i, seg in enumerate(merged):
            start, end = float(seg["start"]), float(seg["end"])
            duration = end - start
            if duration < 0.5:
                continue

            seg_path = os.path.join(self.output_dir, f"_temp_seg_{i}.wav")
            cmd = [
                "ffmpeg", "-nostdin",
                "-i", self.audio_path,
                "-ss", str(start), "-t", str(duration),
                "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1",
                "-y", seg_path,
            ]
            subprocess.run(
                cmd, stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                timeout=60,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            )

            try:
                with open(seg_path, "rb") as audio_file:
                    response = client.audio.transcriptions.create(
                        model="whisper-1",
                        file=audio_file,
                        response_format="verbose_json",
                        timestamp_granularities=["segment"],
                    )

                if hasattr(response, "segments") and response.segments:
                    for ws in response.segments:
                        transcript_segments.append({
                            "start_time": f"{start + ws.start:.2f}",
                            "end_time": f"{start + ws.end:.2f}",
                            "text": ws.text.strip(),
                        })
                elif hasattr(response, "text") and response.text.strip():
                    transcript_segments.append({
                        "start_time": f"{start:.2f}",
                        "end_time": f"{end:.2f}",
                        "text": response.text.strip(),
                    })
            except Exception as e:
                print(f"[WARN] Transcription error for segment {i}: {e}")
            finally:
                if os.path.exists(seg_path):
                    os.remove(seg_path)

        transcript_segments.sort(key=lambda x: float(x["start_time"]))
        transcript = {"lecture_id": os.path.basename(self.output_dir), "segments": transcript_segments}
        print(f"[TRANSCRIBE] Generated {len(transcript_segments)} transcript segments")
        return transcript
