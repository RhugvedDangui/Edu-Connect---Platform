"""
Tagger - Streamlit PDF cropper tool for creating diagram datasets
Run with: streamlit run tools/tagger.py
"""

import streamlit as st
import fitz  # PyMuPDF
import os
import re
from pathlib import Path
from PIL import Image
from streamlit_cropper import st_cropper
import streamlit.components.v1 as components

# --- CONFIGURATION ---
TOOLS_DIR = Path(__file__).parent
RAG_DATA_DIR = TOOLS_DIR.parent / "rag_data"
BOOKS_FOLDER = RAG_DATA_DIR / "books"
OUTPUT_FOLDER = RAG_DATA_DIR / "diagrams_dataset"

OUTPUT_FOLDER.mkdir(parents=True, exist_ok=True)

st.set_page_config(layout="wide", page_title="Pro Snipping Tool")

# ==========================================
# --- KEYBOARD SHORTCUTS SCRIPT ---
# ==========================================
components.html(
    """
    <script>
    const doc = window.parent.document;
    doc.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        if (e.key === 'ArrowLeft') {
            const buttons = Array.from(doc.querySelectorAll('button'));
            const prevBtn = buttons.find(btn => btn.innerText.includes('◀ Prev'));
            if (prevBtn) prevBtn.click();
        }
        if (e.key === 'ArrowRight') {
            const buttons = Array.from(doc.querySelectorAll('button'));
            const nextBtn = buttons.find(btn => btn.innerText.includes('Next ▶'));
            if (nextBtn) nextBtn.click();
        }
    });
    </script>
    """,
    height=0,
    width=0,
)

# ==========================================
# --- CUSTOM CSS ---
# ==========================================
st.markdown("""
<style>
    .stTextInput input {
        font-size: 20px !important;
        padding-top: 15px !important;
        padding-bottom: 15px !important;
    }
    .stButton button[kind="primary"] {
        font-size: 24px !important;
        font-weight: bold !important;
        padding-top: 20px !important;
        padding-bottom: 20px !important;
        width: 100% !important;
    }
</style>
""", unsafe_allow_html=True)

# --- SESSION STATE ---
if 'page_num' not in st.session_state: st.session_state.page_num = 0
if 'saved_count' not in st.session_state: st.session_state.saved_count = 0
if 'zoom_level' not in st.session_state: st.session_state.zoom_level = 100

# --- HELPER FUNCTIONS ---
def get_pdf_files():
    return [f for f in os.listdir(str(BOOKS_FOLDER)) if f.endswith('.pdf')]

def extract_captions(page):
    captions = []
    text_blocks = page.get_text("blocks")
    for block in text_blocks:
        text = block[4].strip().replace('\n', ' ')
        if re.match(r'^(Figure|Fig|Table|Chart|Box)\.?\s*[\d\.\-]+', text, re.IGNORECASE):
            if len(text) < 200:
                captions.append(text)
    return captions

def sanitize(text):
    return re.sub(r'[<>:"/\\|?*]', '', text)[:150].strip()

# --- MAIN APP ---
st.title("✂️ PDF Cropper Tool")

files = get_pdf_files()
if not files:
    st.error("No PDFs found in 'books' folder!")
    st.stop()

# 1. NAVIGATION BAR
c1, c2, c3, c4, c5 = st.columns([2, 1, 1, 1, 1])
selected_file = c1.selectbox("Select Book", files)
pdf_path = str(BOOKS_FOLDER / selected_file)
doc = fitz.open(pdf_path)
total_pages = len(doc)

if c2.button("◀ Prev") and st.session_state.page_num > 0:
    st.session_state.page_num -= 1
if c3.button("Next ▶") and st.session_state.page_num < total_pages - 1:
    st.session_state.page_num += 1
    
st.session_state.page_num = c4.number_input("Page", 1, total_pages, st.session_state.page_num + 1) - 1

zoom_val = c5.slider("Zoom", 50, 200, 100, step=10)

# 2. LOAD PAGE
page = doc.load_page(st.session_state.page_num)

display_dpi = int(150 * (zoom_val / 100))
pix = page.get_pixmap(dpi=display_dpi, alpha=False) 
img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

col_left, col_right = st.columns([2, 1])

with col_left:
    st.markdown("### 1. Drag Box")
    cropped_box = st_cropper(
        img,
        realtime_update=True,
        box_color='red',
        aspect_ratio=None,
        return_type='box'
    )

with col_right:
    st.markdown("### 2. Name & Save")
    
    rect = (
        cropped_box['left'],
        cropped_box['top'],
        cropped_box['left'] + cropped_box['width'],
        cropped_box['top'] + cropped_box['height']
    )
    preview_img = img.crop(rect)
    
    st.image(preview_img, caption="Selection Preview", width=500)
    
    st.markdown("---")

    st.markdown("#### 🔍 Find Caption")
    
    captions = extract_captions(page)
    
    search_term = st.text_input("Search page text (e.g., 'Waterfall')", "")
    
    found_lines = []
    if search_term:
        all_text = page.get_text("blocks")
        for block in all_text:
            txt = block[4].strip().replace('\n', ' ')
            if search_term.lower() in txt.lower():
                found_lines.append(txt)
    
    options = ["-- Select or Type Below --"] + captions + found_lines
    
    selected_option = st.selectbox("Detected / Found Text:", options)
    
    if selected_option != "-- Select or Type Below --":
        default_val = sanitize(selected_option)
    else:
        default_val = ""

    fname = st.text_input("Filename:", value=default_val)
    
    if st.button("💾 Save Image", type="primary"):
        if fname:
            scale_x = page.rect.width / img.width
            scale_y = page.rect.height / img.height
            
            pdf_x0 = rect[0] * scale_x
            pdf_y0 = rect[1] * scale_y
            pdf_x1 = rect[2] * scale_x
            pdf_y1 = rect[3] * scale_y
            
            crop_rect = fitz.Rect(pdf_x0, pdf_y0, pdf_x1, pdf_y1)
            
            pix_hq = page.get_pixmap(clip=crop_rect, dpi=200, alpha=False)
            
            final_name = fname if fname.endswith(".png") else f"{fname}.png"
            save_path = str(OUTPUT_FOLDER / final_name)
            
            cnt = 1
            base, ext = os.path.splitext(final_name)
            while os.path.exists(save_path):
                save_path = str(OUTPUT_FOLDER / f"{base}_{cnt}{ext}")
                cnt += 1
            
            pix_hq.save(save_path)
            st.session_state.saved_count += 1
            st.toast(f"✅ Saved: {final_name}")
        else:
            st.error("Please enter a filename!")

    st.write(f"**Total Saved:** {st.session_state.saved_count}")
    
    with st.expander("📄 View Full Page Text"):
        st.text(page.get_text())
