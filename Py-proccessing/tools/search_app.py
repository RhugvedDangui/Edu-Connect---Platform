"""
AI Classroom Search - Streamlit search UI
Run with: streamlit run tools/search_app.py
"""

import streamlit as st
import pickle
import os
import re
from pathlib import Path
from sentence_transformers import SentenceTransformer, CrossEncoder, util
import torch

# --- CONFIGURATION ---
TOOLS_DIR = Path(__file__).parent
RAG_DATA_DIR = TOOLS_DIR.parent / "rag_data"
VECTOR_STORE_PATH = RAG_DATA_DIR / "vector_store.pkl"

st.set_page_config(page_title="AI Classroom Search", layout="wide", page_icon="🎓")

# --- 0. HELPER FUNCTIONS ---
def clean_extracted_text(text):
    if not text: return ""
    text = re.sub(r'(\w)\s+(i|l|r|f)(\w+)', r'\1\2\3', text)
    text = re.sub(r'\[.*?\]', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

# --- 1. LOAD AI BRAINS ---
@st.cache_resource
def load_resources():
    st.write("Loading AI Models...")
    
    bi_encoder = SentenceTransformer('all-MiniLM-L6-v2')
    cross_encoder = CrossEncoder('cross-encoder/ms-marco-MiniLM-L-6-v2')
    
    if not VECTOR_STORE_PATH.exists():
        st.error(f"❌ '{VECTOR_STORE_PATH}' not found. Run build_brain.py first.")
        st.stop()
        
    with open(VECTOR_STORE_PATH, "rb") as f:
        stored_data = pickle.load(f)
        
    return bi_encoder, cross_encoder, stored_data['embeddings'], stored_data['data']

try:
    bi_encoder, cross_encoder, doc_embeddings, knowledge_base = load_resources()
except Exception as e:
    st.error(f"Error loading brain: {e}")
    st.stop()

# --- 2. SMART SEARCH FUNCTION (Re-Ranking + Context) ---
def search_knowledge_base(query):
    if not query: return []
    
    query_embedding = bi_encoder.encode(query, convert_to_tensor=True)
    doc_embeddings_tensor = torch.tensor(doc_embeddings)
    hits = util.semantic_search(query_embedding, doc_embeddings_tensor, top_k=30)
    
    candidate_pairs = []
    candidate_indices = []
    
    for hit in hits[0]:
        idx = hit['corpus_id']
        text = clean_extracted_text(knowledge_base[idx]['content'])
        candidate_pairs.append([query, text])
        candidate_indices.append(idx)
        
    if not candidate_pairs: return []
    
    scores = cross_encoder.predict(candidate_pairs)
    
    results_with_scores = sorted(
        list(zip(candidate_indices, scores)), 
        key=lambda x: x[1], 
        reverse=True
    )
    
    top_results = results_with_scores[:5]
    
    final_output = []
    seen_indices = set()
    
    for idx, score in top_results:
        if idx in seen_indices: continue
        
        combined_text = []
        source_file = knowledge_base[idx]['source']
        
        for i in range(-2, 0):
            check_idx = idx + i
            if check_idx >= 0 and knowledge_base[check_idx]['source'] == source_file:
                clean_t = clean_extracted_text(knowledge_base[check_idx]['content'])
                combined_text.append(clean_t)
                seen_indices.add(check_idx)

        main_text = clean_extracted_text(knowledge_base[idx]['content'])
        combined_text.append(f"**👉 {main_text}**") 
        seen_indices.add(idx)

        for i in range(1, 3):
            check_idx = idx + i
            if check_idx < len(knowledge_base) and knowledge_base[check_idx]['source'] == source_file:
                clean_t = clean_extracted_text(knowledge_base[check_idx]['content'])
                combined_text.append(clean_t)
                seen_indices.add(check_idx)

        final_output.append({
            'source': source_file,
            'page': knowledge_base[idx]['page'],
            'score': score,
            'content': "\n\n".join(combined_text)
        })
        
    return final_output

# --- 3. MAIN UI ---
st.title("🎓 AI Classroom Search (Smart Re-Ranking)")

col1, col2 = st.columns([3, 1])
with col1:
    user_query = st.text_input("🔍 Search Topic:", placeholder="E.g., advantages of waterfall")
with col2:
    st.write("") 
    st.write("")
    search_clicked = st.button("Search", type="primary", use_container_width=True)

if user_query or search_clicked:
    if user_query:
        with st.spinner("Searching and Re-Ranking..."):
            results = search_knowledge_base(user_query)
            
        if results:
            st.success(f"Found {len(results)} High-Quality Matches:")
            
            for res in results:
                with st.container():
                    st.markdown("---")
                    st.subheader(f"📄 {res['source']} (Page {res['page']})")
                    score_color = "green" if res['score'] > 0.5 else "red"
                    st.markdown(f"**Relevance Confidence:** :{score_color}[{res['score']:.4f}]")
                    
                    st.markdown(res['content'])
        else:
            st.warning("No notes found on this topic.")
