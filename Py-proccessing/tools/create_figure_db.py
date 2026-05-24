"""
Create Figure DB - Indexes diagram images into diagram_store.pkl
Run from Py-proccessing/: python tools/create_figure_db.py
"""

import os
import pickle
from pathlib import Path
from sentence_transformers import SentenceTransformer

# --- CONFIGURATION ---
TOOLS_DIR = Path(__file__).parent
RAG_DATA_DIR = TOOLS_DIR.parent / "rag_data"
OUTPUT_FOLDER = RAG_DATA_DIR / "diagrams_dataset"
DB_FILE = RAG_DATA_DIR / "diagram_store.pkl"
MODEL_NAME = "all-MiniLM-L6-v2"


def build_db():
    dataset = []
    print(f"📂 Reading images from '{OUTPUT_FOLDER}'...")
    
    if not OUTPUT_FOLDER.exists():
        print("Folder not found.")
        return

    for filename in os.listdir(str(OUTPUT_FOLDER)):
        if filename.endswith(".png"):
            label = filename.replace(".png", "")
            
            dataset.append({
                "image_path": str(OUTPUT_FOLDER / filename),
                "label": label,
                "caption": label,
                "source": "Manual Tag",
                "page": "N/A"
            })
            print(f"   Indexed: {label}")

    if not dataset:
        print("No images found! Use tagger.py first.")
        return

    print("🧠 Learning labels...")
    model = SentenceTransformer(MODEL_NAME)
    embeddings = model.encode([d['label'] for d in dataset])

    with open(str(DB_FILE), "wb") as f:
        pickle.dump({"data": dataset, "embeddings": embeddings}, f)
    
    print("🚀 Done! Your custom dataset is ready.")


if __name__ == "__main__":
    build_db()
