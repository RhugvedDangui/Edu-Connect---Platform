"""
Chat Service
Dual-mode AI chat handler — routes questions between Textbook Mode and Concept Mode.
"""

import json
import os
from openai import OpenAI
from config.settings import OPENAI_CHAT_MODEL


class ChatService:
    def __init__(self, api_key, lecture_dir):
        self.client = OpenAI(api_key=api_key)
        self.lecture_dir = lecture_dir
        self._load_context()

    def _load_context(self):
        """Load lecture data for context."""
        self.notes = ""
        self.transcript = ""
        self.topics = {}
        self.textbook_mapping = {}

        notes_path = os.path.join(self.lecture_dir, "notes.md")
        if os.path.exists(notes_path):
            with open(notes_path, "r", encoding="utf-8") as f:
                self.notes = f.read()

        transcript_path = os.path.join(self.lecture_dir, "transcript.json")
        if os.path.exists(transcript_path):
            with open(transcript_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.transcript = " ".join(seg["text"] for seg in data.get("segments", []))

        topics_path = os.path.join(self.lecture_dir, "segmented_topics.json")
        if os.path.exists(topics_path):
            with open(topics_path, "r", encoding="utf-8") as f:
                self.topics = json.load(f)

        mapping_path = os.path.join(self.lecture_dir, "topic_textbook_mapping.json")
        if os.path.exists(mapping_path):
            with open(mapping_path, "r", encoding="utf-8") as f:
                self.textbook_mapping = json.load(f)

    def detect_mode(self, question):
        """Detect whether to use Textbook Mode or Concept Mode."""
        q = question.lower()

        textbook_keywords = [
            "definition", "as per textbook", "according to book",
            "textbook says", "book definition", "formal definition",
            "official definition", "what does the textbook",
            "reference", "page number", "chapter",
        ]
        concept_keywords = [
            "explain in simple words", "example", "why does",
            "how does", "what happens when", "can you explain",
            "in simple terms", "elaborate", "break down",
            "real world", "practical", "analogy", "difference between",
            "compare", "relate", "simplify",
        ]

        tb_score = sum(1 for kw in textbook_keywords if kw in q)
        cp_score = sum(1 for kw in concept_keywords if kw in q)

        return "textbook" if tb_score > cp_score else "concept"

    def chat(self, question, mode=None, history=None):
        """Process a chat question in the appropriate mode."""
        if mode is None:
            mode = self.detect_mode(question)
        if history is None:
            history = []

        answer = self._textbook_mode(question, history) if mode == "textbook" else self._concept_mode(question, history)

        return {
            "answer": answer,
            "mode": mode,
            "mode_label": "Textbook Mode" if mode == "textbook" else "Concept Mode",
        }

    def _textbook_mode(self, question, history):
        tb_context = ""
        for mapping in self.textbook_mapping.get("mappings", []):
            for match in mapping.get("matches", []):
                tb_context += f"\nSource: {match.get('chapter_name', '')} (Page {match.get('page_number', '')})\n"
                tb_context += f"{match.get('content', '')}\n"

        system_prompt = (
            "You are a strictly textbook-grounded assistant.\n\n"
            "Answer only from the retrieved textbook data provided below.\n"
            "Do not generalize beyond it.\n"
            "If the answer is not available in the textbook data, clearly say:\n"
            '"This information is not available in the textbook content."\n\n'
            "Always cite the source (chapter and page) when answering.\n\n"
            "Textbook Content:\n"
            + (tb_context if tb_context else "No textbook content available.")
        )

        messages = [{"role": "system", "content": system_prompt}]
        for h in history[-6:]:
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
        messages.append({"role": "user", "content": question})

        response = self.client.chat.completions.create(
            model=OPENAI_CHAT_MODEL, messages=messages, temperature=0.2, max_tokens=2000
        )
        return response.choices[0].message.content

    def _concept_mode(self, question, history):
        system_prompt = (
            "You are a conceptual teacher assistant for this lecture.\n\n"
            "You have access to the following lecture notes and transcript. "
            "Use them to answer questions clearly and intuitively.\n"
            "Do not claim textbook source - use general knowledge carefully to explain concepts.\n"
            "Be educational, clear, and provide examples when helpful.\n\n"
            f"Lecture Notes:\n{self.notes[:8000] if self.notes else 'No notes available.'}\n\n"
            f"Lecture Transcript (excerpt):\n{self.transcript[:4000] if self.transcript else 'No transcript available.'}"
        )

        messages = [{"role": "system", "content": system_prompt}]
        for h in history[-6:]:
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
        messages.append({"role": "user", "content": question})

        response = self.client.chat.completions.create(
            model=OPENAI_CHAT_MODEL, messages=messages, temperature=0.5, max_tokens=2000
        )
        return response.choices[0].message.content
