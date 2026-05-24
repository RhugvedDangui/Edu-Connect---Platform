# Edu Connect - Intelligent LMS

Edu Connect is an AI-powered Learning Management System (LMS) designed to bridge the gap between classroom teaching and textbook learning. 

The platform captures classroom lectures, automatically processes the audio through an AI pipeline (transcription, topic segmentation, and summarization), and provides students with structured, topic-wise study notes. It also features a conversational AI assistant that allows students to ask questions specifically based on the context of the lecture.

## 🛠️ Technology Stack
- **Frontend**: React (Vite) + Tailwind CSS
- **Backend**: Node.js + Express.js
- **Database**: MongoDB (Mongoose)
- **AI Processing Engine**: Python + FastAPI (using Whisper for transcription and LLMs for generation/RAG)

---

## 🚀 How to Run the Project Locally

The platform consists of three separate servers that need to run simultaneously. Follow these steps to get everything up and running:

### Prerequisites
Make sure you have the following installed on your system:
- **Node.js** (v16+)
- **Python** (v3.8+)
- **MongoDB** (running locally on your machine)

### Step 1: Start MongoDB
Ensure your local MongoDB server is running. You can typically do this by running `mongod` in your terminal or starting the MongoDB service.

### Step 2: Start the Python AI Server
This server handles all the heavy lifting for AI processing, transcriptions, and chatbot queries.
```bash
cd Py-proccessing
# (Optional but recommended) Create and activate a virtual environment
# python -m venv venv
# .\venv\Scripts\activate

# Install requirements
pip install -r requirements.txt

# Start the FastAPI server
python app.py
```

### Step 3: Start the Node.js Backend
This server handles user authentication, database management, and acts as the middleman between the frontend and the AI engine.
```bash
cd backend

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Step 4: Start the React Frontend
This is the user interface where Teachers upload lectures and Students consume the content.
```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

### 🔑 Test Accounts
If you need to test the system without registering new accounts, the database includes a seeding script (`backend/seed.js`) with the following default accounts:

- **Admin:** `admin@educonnect.com` / `Admin@123`
- **Sub-Admin:** `arun.gupta@educonnect.com` / `SubAdmin@123`
- **Teacher:** `rajesh.sharma@educonnect.com` / `Teacher@123`
- **Student:** `arjun.nair@educonnect.com` / `Student@123`
