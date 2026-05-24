"""
Topic Segmenter Service
Uses GPT-4o-mini to segment merged lecture content into academic topics.
"""

import json
from openai import OpenAI
from config.settings import OPENAI_CHAT_MODEL, MAX_CONTENT_LENGTH


class SegmenterService:
    def __init__(self, api_key):
        self.client = OpenAI(api_key=api_key)

    def segment(self, merged_content):
        """Segment merged lecture content into well-defined academic topics."""
        timeline = merged_content.get("timeline", [])

        content_text = ""
        for item in timeline:
            time_str = f"[{item['start_time']:.0f}s-{item['end_time']:.0f}s]"
            if item["type"] == "speech":
                content_text += f"{time_str} INSTRUCTOR: {item['text']}\n"
            elif item["type"] == "visual_text":
                content_text += f"{time_str} SLIDE/BOARD: {item['text']}\n"
            elif item["type"] == "diagram":
                content_text += f"{time_str} DIAGRAM: {item['text']}\n"

        if len(content_text) > MAX_CONTENT_LENGTH:
            content_text = content_text[:MAX_CONTENT_LENGTH] + "\n[... content truncated ...]"

        system_prompt = """You are an academic content segmentation system.

Segment the merged lecture into well-defined academic topics.

Rules:
- One core concept per topic.
- Titles must reflect conceptual meaning.
- Use transcript AND visuals.
- Do not hallucinate new content.
- Maintain timestamp boundaries.
- Each topic must have clear start and end times from the content.

Return ONLY valid JSON in this exact format:
{
  "topics": [
    {
      "title": "Topic title reflecting the concept",
      "start_time": "start timestamp in seconds",
      "end_time": "end timestamp in seconds",
      "lecture_content": "Summary of what the instructor said about this topic",
      "visual_refs": ["Description of relevant visuals/diagrams shown during this topic"]
    }
  ]
}"""

        user_prompt = f"""Analyze this lecture content and segment it into academic topics:

{content_text}

Return the segmented topics as JSON."""

        try:
            response = self.client.chat.completions.create(
                model=OPENAI_CHAT_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.3,
                max_tokens=4000,
                response_format={"type": "json_object"},
            )

            result = json.loads(response.choices[0].message.content)

            if "topics" not in result:
                result = {"topics": []}

            for topic in result["topics"]:
                topic.setdefault("title", "Untitled Topic")
                topic.setdefault("start_time", "0")
                topic.setdefault("end_time", "0")
                topic.setdefault("lecture_content", "")
                topic.setdefault("visual_refs", [])

            print(f"[SEGMENT] Segmented into {len(result['topics'])} topics")
            return result

        except Exception as e:
            print(f"[SEGMENT ERROR] {e}")
            return {
                "topics": [{
                    "title": "Full Lecture Content",
                    "start_time": "0",
                    "end_time": str(timeline[-1]["end_time"] if timeline else "0"),
                    "lecture_content": merged_content.get("full_transcript", ""),
                    "visual_refs": [],
                }]
            }
