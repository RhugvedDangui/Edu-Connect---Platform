"""
Build Brain - Extracts text from PDFs and creates vector_store.pkl
Run from Py-proccessing/: python tools/build_brain.py
"""

import os
import re
import pdfplumber
import pandas as pd
import pickle
import logging
from pathlib import Path
from sentence_transformers import SentenceTransformer

# --- CONFIGURATION ---
TOOLS_DIR = Path(__file__).parent
RAG_DATA_DIR = TOOLS_DIR.parent / "rag_data"
BOOKS_FOLDER = RAG_DATA_DIR / "books"
DATASET_FILE = RAG_DATA_DIR / "knowledge_base.json"
VECTOR_DB_FILE = RAG_DATA_DIR / "vector_store.pkl"
MODEL_NAME = "all-MiniLM-L6-v2"

logging.getLogger("pdfminer").setLevel(logging.ERROR)


def is_navigational_garbage(text):
    text_lower = text.lower()
    if text_lower.count("section") > 2 or text_lower.count("chapter") > 2:
        return True
    start_phrases = [
        "in this chapter", "this chapter discusses", "summary of", 
        "in section", "the following sections", "overview of"
    ]
    for phrase in start_phrases:
        if text_lower.startswith(phrase):
            return True
    if text.count("?") > 3:
        return True
    return False


def clean_text(text):
    if not text: return ""
    text = re.sub(r'(\w+)-\s+(\w+)', r'\1\2', text)
    text = re.sub(r'(Figure|Table|Chapter)\s+\d+(\.\d+)*', '', text)
    text = re.sub(r'\b\d+\b', '', text)
    text = text.replace('\n', ' ').replace('\r', '')
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def extract_text_from_pdfs(folder_path):
    chunks = []
    folder = str(folder_path)
    print(f"📂 Scanning '{folder}' for PDFs...")
    
    if not os.path.exists(folder):
        os.makedirs(folder)
        print(f"⚠️ Created '{folder}' folder. Please put PDFs inside!")
        return []

    for filename in os.listdir(folder):
        if filename.endswith(".pdf"):
            file_path = os.path.join(folder, filename)
            print(f"   📖 Reading: {filename}...")
            
            try:
                with pdfplumber.open(file_path) as pdf:
                    total_pages = len(pdf.pages)
                    
                    for i, page in enumerate(pdf.pages):
                        if i % 50 == 0: print(f"      - Processing page {i}/{total_pages}...")

                        try:
                            width, height = page.width, page.height
                            bbox = (0, height * 0.08, width, height * 0.90)
                            cropped_page = page.within_bbox(bbox)
                            raw_text = cropped_page.extract_text()
                        except:
                            raw_text = page.extract_text()

                        cleaned_text = clean_text(raw_text)
                        
                        if cleaned_text and len(cleaned_text.split()) > 50:
                            if is_navigational_garbage(cleaned_text):
                                continue

                            sentences = cleaned_text.split('. ')
                            current_chunk = ""
                            for sentence in sentences:
                                current_chunk += sentence + ". "
                                if len(current_chunk.split()) > 80: 
                                    chunks.append({
                                        "source": filename,
                                        "page": i + 1,
                                        "content": current_chunk.strip()
                                    })
                                    current_chunk = ""
                            if current_chunk:
                                chunks.append({
                                    "source": filename,
                                    "page": i + 1,
                                    "content": current_chunk.strip()
                                })
            except Exception as e:
                print(f"      ❌ Error reading {filename}: {e}")
                            
    return chunks


def build_vector_database():
    data_chunks = extract_text_from_pdfs(BOOKS_FOLDER)
    
    if not data_chunks:
        print("❌ No data found.")
        return

    print(f"✅ Extracted {len(data_chunks)} clean paragraphs.")
    
    df = pd.DataFrame(data_chunks)
    df.to_json(str(DATASET_FILE), orient="records", indent=4)
    print(f"📄 Saved clean dataset to {DATASET_FILE}")

    print("🧠 Loading AI Model & Vectorizing...")
    model = SentenceTransformer(MODEL_NAME)
    embeddings = model.encode(df['content'].tolist(), show_progress_bar=True)
    
    with open(str(VECTOR_DB_FILE), "wb") as f:
        pickle.dump({"data": data_chunks, "embeddings": embeddings}, f)
    
    print(f"🚀 SUCCESS! Brain saved to '{VECTOR_DB_FILE}'.")


if __name__ == "__main__":
    build_vector_database()
