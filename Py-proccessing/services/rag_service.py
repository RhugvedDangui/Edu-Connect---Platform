"""
RAG Service
Connects to the textbook vector store (now in rag_data/) to map lecture topics
to textbook content using bi-encoder + cross-encoder re-ranking.
"""

import os
import pickle
from config.settings import RAG_DATA_DIR, VECTOR_STORE_PATH


class RAGService:
    def __init__(self, textbook_id=""):
        self.textbook_id = textbook_id
        self.knowledge_base = None
        self.embeddings = None
        self.bi_encoder = None
        self.cross_encoder = None
        self._loaded = False

    def _load_rag(self):
        """Load the textbook RAG vector store."""
        if self._loaded:
            return

        if not VECTOR_STORE_PATH.exists():
            print(f"[RAG] vector_store.pkl not found at {VECTOR_STORE_PATH}")
            self._loaded = True
            return

        try:
            from sentence_transformers import SentenceTransformer, CrossEncoder
            from config.settings import BI_ENCODER_MODEL, CROSS_ENCODER_MODEL

            self.bi_encoder = SentenceTransformer(BI_ENCODER_MODEL)
            self.cross_encoder = CrossEncoder(CROSS_ENCODER_MODEL)

            with open(VECTOR_STORE_PATH, "rb") as f:
                stored_data = pickle.load(f)

            self.embeddings = stored_data["embeddings"]
            self.knowledge_base = stored_data["data"]
            print(f"[RAG] Loaded {len(self.knowledge_base)} knowledge base entries")
        except Exception as e:
            print(f"[RAG] Failed to load RAG: {e}")

        self._loaded = True

    def _search(self, query, top_k=5):
        """Search the knowledge base for relevant content."""
        self._load_rag()
        if not self.bi_encoder or not self.knowledge_base:
            return []

        try:
            import torch
            from sentence_transformers import util

            query_embedding = self.bi_encoder.encode(query, convert_to_tensor=True)
            doc_embeddings_tensor = torch.tensor(self.embeddings)
            hits = util.semantic_search(query_embedding, doc_embeddings_tensor, top_k=20)

            candidate_pairs, candidate_indices = [], []
            for hit in hits[0]:
                idx = hit["corpus_id"]
                candidate_pairs.append([query, self.knowledge_base[idx].get("content", "")])
                candidate_indices.append(idx)

            if not candidate_pairs:
                return []

            scores = self.cross_encoder.predict(candidate_pairs)
            results_with_scores = sorted(
                zip(candidate_indices, scores), key=lambda x: x[1], reverse=True
            )[:top_k]

            return [
                {
                    "source": self.knowledge_base[idx].get("source", ""),
                    "page": self.knowledge_base[idx].get("page", ""),
                    "content": self.knowledge_base[idx].get("content", ""),
                    "score": float(score),
                }
                for idx, score in results_with_scores
            ]
        except Exception as e:
            print(f"[RAG SEARCH ERROR] {e}")
            return []

    def map_topics(self, topics_data):
        """Map each topic to relevant textbook content."""
        topics = topics_data.get("topics", [])
        mappings = []

        for topic in topics:
            title = topic.get("title", "")
            content = topic.get("lecture_content", "")
            query = f"{title}. {content[:500]}"
            results = self._search(query)

            mapping = {
                "topic_title": title,
                "textbook_id": self.textbook_id,
                "matches": [
                    {
                        "chapter_name": r["source"],
                        "page_number": r["page"],
                        "content": r["content"],
                        "relevance_score": r["score"],
                    }
                    for r in results
                ] if results else [],
            }
            if not results:
                mapping["note"] = "No matching textbook content found"
            mappings.append(mapping)

        return {"textbook_id": self.textbook_id, "mappings": mappings}
