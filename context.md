# Edu Connect (FYP-Platform) - Project Context & Workflow Guide

This document outlines the architecture, data flow, and implementation details of the Edu Connect project. It serves as a centralized context file for the platform.

## 🏗️ System Architecture Overview

The system is divided into three main components:

1. **Frontend (`/frontend`)**: A React (Vite) application utilizing TailwindCSS for styling and Axios for API communication. It manages the user interface for Students, Teachers, Sub-Admins, and Admins.
2. **Backend (`/backend`)**: A Node.js & Express.js server connected to MongoDB (Mongoose). It handles authentication (JWT), user roles, LMS business logic (Classrooms, Subjects, Assignments), and acts as a middleman to trigger AI processing.
3. **AI Processing Server (`/Py-proccessing`)**: A Python FastAPI service that processes heavy multimedia and AI tasks. It handles audio extraction, transcription, translation, topic segmentation, note generation, and Retrieval-Augmented Generation (RAG) for the lecture chat feature.

---

## 🗄️ Database Schema & Entities

The MongoDB database is centered around a multi-tenant Learning Management System (LMS) model. Key entities include:

- **Users**: Differentiated by roles (`student`, `teacher`, `subadmin`, `admin`).
- **AcademicTerm & Course**: Defines the academic structure.
- **Classroom**: The primary grouping mechanism. Has a one-to-many relationship with `Subject`.
- **ClassMembership**: Links a `User` to a `Classroom` with a specific role and status (`pending`, `approved`).
- **Subject**: Contains educational content. Associated with a Classroom and a Teacher.
- **Lecture**: Video content uploaded to a subject. Holds metadata and paths to processed AI outputs (notes, transcripts).
- **LectureTopic**: Represents a specific segment of a lecture. Stores the `notesUrl` (pointing to cloud storage), `startTime`, `endTime`, and summaries.

---

## 🔄 Core Workflows

### 1. User Authentication & Role Management
1. **Signup/Login**: Users authenticate via `/api/auth/login`. The backend issues a JWT token.
2. **Persistence**: The token is stored in `localStorage` on the frontend.
3. **Protected Routes**: Frontend routing uses the token to protect views. The backend uses the `protect` middleware (`authMiddleware.js`) to secure endpoints.

### 2. Classroom & Subject Management
1. **Creation**: Teachers/Admins create classrooms. The creator is automatically assigned as a teacher in `ClassMembership`.
2. **Joining**: Students use a classroom code to send a join request.
3. **Subject Linking**: Teachers create Subjects within a Classroom. Lectures are then uploaded under specific Subjects.

### 3. Decoupled Audio Processing & Content Generation Workflow
This is the simplified, decoupled flow for handling audio and generating notes.

1. **Capture & Upload (Teacher App)**
   - A separate frontend application (Teacher App) records the live classroom audio.
   - It directly uploads the raw audio file to cloud storage (e.g., AWS S3, Cloudinary, or Google Drive).
2. **Trigger Processing**
   - After the upload finishes, the Teacher App sends an API request to the AI processing backend (Python server).
   - This request includes the URL of the uploaded audio file and the context (Subject/Class).
3. **AI Pipeline (Cloud Backend)**
   - The Python server fetches the audio file from the cloud storage URL.
   - It runs the audio through the transcription model (Whisper).
   - It segments the transcript into logical chunks/topics.
   - It generates study notes and summaries for each specific topic using an LLM.
4. **Database Storage**
   - The generated notes (documents, JSON, or markdown) are uploaded back to cloud storage.
   - The Python server connects to the MongoDB database.
   - It creates `LectureTopic` entries for each segment, saving the `notesUrl` (the cloud link to the generated notes), `startTime`, `endTime`, etc.
5. **Student Consumption (Frontend)**
   - A student navigates to the specific lecture on the frontend platform.
   - The frontend queries the backend for that specific `lectureId`.
   - The backend retrieves the separate topics from the `LectureTopic` collection.
   - The UI fetches the notes from the provided `notesUrl` and displays them cleanly, separated by topic.

### 4. Lecture AI Chat (RAG Workflow)
1. **Query**: A student asks a question in the lecture chat UI.
2. **Request**: Frontend sends the question to the backend.
3. **Forward**: Backend forwards the question and `lectureId` to the Python Server (`chat_routes.py`).
4. **Retrieval**: Python server's `chat_service.py` searches the vector index for the specific lecture.
5. **Generation**: The LLM generates an answer based strictly on the retrieved context.

---

## 🛠️ Guide for Making Future Changes

### Adding a New Frontend Feature (e.g., "Student Dashboard Stats")
1. **UI Component**: Create a new component in `frontend/src/components/` or `frontend/src/pages/`.
2. **API Service**: Define the Axios call in `frontend/src/services/api.js` (or similar).
3. **Backend Route**: Add an endpoint in `backend/routes/`.
4. **Backend Controller**: Write the logic to fetch/aggregate the stats in `backend/controllers/`.

### Modifying the Database Schema
1. Open the relevant file in `backend/models/`.
2. Add your new field (e.g., `viewCount: { type: Number, default: 0 }`).
3. Update the corresponding controller to handle saving/updating this new field.

## 🚀 Running the Platform Locally

1. **Database**: Ensure MongoDB is running locally (`mongod`).
2. **Python Server**: 
   ```bash
   cd Py-proccessing
   pip install -r requirements.txt
   python app.py
   ```
3. **Node.js Backend**:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
4. **React Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
