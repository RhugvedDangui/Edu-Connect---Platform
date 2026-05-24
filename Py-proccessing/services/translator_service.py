"""
Translator Service
Translates generated notes to multiple languages while preserving Markdown structure.
"""

import os
from openai import OpenAI
from config.settings import OPENAI_CHAT_MODEL, MAX_TRANSLATION_CHUNK


class TranslatorService:
    def __init__(self, api_key):
        self.client = OpenAI(api_key=api_key)

    def translate(self, notes_md, languages, output_dir):
        """Translate notes to specified languages."""
        os.makedirs(output_dir, exist_ok=True)
        translations = []

        for lang in languages:
            lang = lang.strip().lower()
            if not lang:
                continue

            print(f"[TRANSLATE] Translating to {lang}...")
            try:
                translated = self._translate_to_language(notes_md, lang)
                filename = f"{lang}.md"
                filepath = os.path.join(output_dir, filename)
                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(translated)
                translations.append({"language": lang, "path": filepath, "filename": filename})
                print(f"[TRANSLATE] {lang} translation saved")
            except Exception as e:
                print(f"[TRANSLATE ERROR] {lang}: {e}")

        return translations

    def _translate_to_language(self, text, language):
        if len(text) <= MAX_TRANSLATION_CHUNK:
            return self._translate_chunk(text, language)

        sections = text.split("\n---\n")
        translated_sections = [
            self._translate_chunk(s, language) for s in sections if s.strip()
        ]
        return "\n---\n".join(translated_sections)

    def _translate_chunk(self, text, language):
        system_prompt = f"""You are an academic translator. Translate the following Markdown notes to {language}.

Rules:
- Preserve all Markdown formatting (headings, bullets, bold, etc.)
- Preserve academic terminology accuracy
- Do NOT paraphrase definitions - translate them literally
- Keep technical terms in English in parentheses where appropriate
- Maintain the exact same structure
- Keep any code or formulas unchanged

Return only the translated Markdown."""

        response = self.client.chat.completions.create(
            model=OPENAI_CHAT_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text},
            ],
            temperature=0.2,
            max_tokens=4000,
        )
        return response.choices[0].message.content
