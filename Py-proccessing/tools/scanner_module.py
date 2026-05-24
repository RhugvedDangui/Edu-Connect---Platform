"""
Scanner Module - Streamlit video scanner with OCR + knowledge base search
Run with: streamlit run tools/scanner_module.py
"""

import streamlit as st
import cv2
import numpy as np
import os
from difflib import SequenceMatcher


def clean_image(image):
    """Pre-processing: Converts to B&W to make text pop."""
    if image is None: return None
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    _, thresh = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)
    return thresh


def is_duplicate(new_text, old_text, threshold=0.85):
    """Checks if new text is just a typo of the old text."""
    if not old_text: return False
    ratio = SequenceMatcher(None, new_text.lower(), old_text.lower()).ratio()
    return ratio > threshold


def search_knowledge_base(query, model, index, knowledge_base, top_k=3):
    """Searches the database using the provided models."""
    if not query: return []
    query_vector = model.encode([query])
    distances, indices = index.search(query_vector, top_k)
    results = []
    for i, idx in enumerate(indices[0]):
        if idx != -1:
            item = knowledge_base[idx]
            item['score'] = float(distances[0][i])
            results.append(item)
    return results


def process_video_file(video_path, model, index, knowledge_base, reader):
    """Reads a video file and performs OCR on frames."""
    
    st.header("🎬 Video Lecture Analysis")
    
    video_display = st.empty()
    status_box = st.empty()
    results_container = st.container()
    
    cap = cv2.VideoCapture(video_path)
    
    if not cap.isOpened():
        st.error("Error opening video file.")
        return

    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps == 0: fps = 30
    
    frame_skip = int(fps * 2) 
    frame_count = 0
    
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        frame_count += 1
        
        if frame_count % 5 == 0:
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            video_display.image(frame_rgb, channels="RGB", use_container_width=True, caption=f"Processing Frame: {frame_count}")
        
        if frame_count % frame_skip == 0:
            status_box.info(f"🔍 Scanning frame {frame_count} for text...")
            
            try:
                clean_frame = clean_image(frame)
                result = reader.readtext(clean_frame, detail=0)
                detected_text = " ".join(result)
                
                if detected_text:
                    last_seen = st.session_state.get('last_query', "")
                    
                    if is_duplicate(detected_text, last_seen):
                         status_box.success(f"✅ Topic Unchanged: '{last_seen}'")
                    else:
                        status_box.success(f"🚀 New Topic Detected: **'{detected_text}'**")
                        st.session_state['last_query'] = detected_text
                        
                        results = search_knowledge_base(detected_text, model, index, knowledge_base)
                        
                        with results_container:
                            results_container.empty() 
                            st.markdown("---")
                            st.markdown(f"### 📚 Results for: {detected_text}")
                            
                            if not results:
                                st.warning("No diagrams found for this text.")
                            else:
                                for res in results:
                                    c1, c2 = st.columns([2, 1])
                                    with c1:
                                        st.subheader(f"📄 {res['book_name']}")
                                        st.caption(f"Page {res['page_num']+1}")
                                        st.write(f"...{res['text']}...")
                                    with c2:
                                        if os.path.exists(res['image_path']):
                                            st.image(res['image_path'], use_container_width=True)
                                        else:
                                            st.warning("Image missing")
                                    st.divider()

            except Exception as e:
                print(f"Error processing frame: {e}")
                
    cap.release()
    status_box.success("✅ Video processing complete.")
