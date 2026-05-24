"""
Notes Service
Generates structured academic notes using GPT-4o-mini,
grounded in instructor lecture content and textbook RAG content.
"""

import json
from openai import OpenAI
from config.settings import OPENAI_CHAT_MODEL


class NotesService:
    def __init__(self, api_key):
        self.client = OpenAI(api_key=api_key)

    def generate(self, topics_data, textbook_mapping):
        """Generate structured academic notes in Markdown format."""
        topics = topics_data.get("topics", [])
        mappings = textbook_mapping.get("mappings", [])

        mapping_by_title = {m.get("topic_title", ""): m for m in mappings}
        all_notes = []

        for topic in topics:
            title = topic.get("title", "")
            lecture_content = topic.get("lecture_content", "")
            visual_refs = topic.get("visual_refs", [])

            tb_matches = mapping_by_title.get(title, {}).get("matches", [])
            textbook_context = ""
            for match in tb_matches[:3]:
                textbook_context += f"\nSource: {match.get('chapter_name', '')} (Page {match.get('page_number', '')})\n"
                textbook_context += f"{match.get('content', '')}\n"

            note = self._generate_topic_notes(title, lecture_content, visual_refs, textbook_context)
            all_notes.append(note)

        full_notes = "# Lecture Notes\n\n"
        full_notes += "*Generated from lecture analysis*\n\n---\n\n"
        full_notes += "\n\n---\n\n".join(all_notes)
        return full_notes

    def _generate_topic_notes(self, title, lecture_content, visual_refs, textbook_context):
        system_prompt = """You are an academic note generation system.

Generate structured notes strictly using:
- Instructor lecture content
- Retrieved textbook content

Rules:
- No fabricated textbook information
- If instructor adds additional explanation not in textbook, clearly mark: "**Instructor Additional Explanation**"
- If conflict occurs, prioritize textbook
- Maintain academic structure
- Avoid generic summarization

Output format (Markdown):

## Topic Title

### Textbook Definition
[Definition from textbook if available]

### Concept Explanation
[Detailed explanation combining textbook and lecture]

### Diagram Explanation
[If visual references exist, explain the diagrams]

### Key Points
- Point 1
- Point 2
- ...

### Examples
[Examples from lecture and textbook]

### Exam Important Highlights
> [Key points likely to appear in exams]

### Textbook Reference
- **Chapter:** [chapter name]
- **Page:** [page number]

Return Markdown only."""

        user_content = f"""Topic: {title}

Instructor Lecture Content:
{lecture_content}

Visual References:
{json.dumps(visual_refs, indent=2) if visual_refs else 'None'}

Textbook Content Retrieved:
{textbook_context if textbook_context else 'No textbook content available for this topic.'}

Generate structured academic notes for this topic."""

        try:
            response = self.client.chat.completions.create(
                model=OPENAI_CHAT_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_content},
                ],
                temperature=0.3,
                max_tokens=3000,
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"[NOTE GEN ERROR] {e}")
            notes = f"## {title}\n\n### Lecture Content\n{lecture_content}\n\n"
            if visual_refs:
                notes += "### Visual References\n" + "".join(f"- {ref}\n" for ref in visual_refs)
            if textbook_context:
                notes += f"\n### Textbook References\n{textbook_context}\n"
            return notes
