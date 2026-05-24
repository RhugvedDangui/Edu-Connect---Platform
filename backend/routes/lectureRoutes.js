import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { protect } from '../middleware/authMiddleware.js';
import {
  uploadLecture,
  processLecture,
  getLectureStatus,
  getLectures,
  getLecturesBySubject,
  getLectureNotes,
  getLectureTranscript,
  getLectureTopics,
  getTranslation,
  getLectureData,
  deleteLecture,
} from '../controllers/lectureController.js';
import { chatWithLecture } from '../controllers/chatController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload dir exists at startup
const uploadDir = path.join(__dirname, '..', 'data', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const router = express.Router();

// Configure multer for video upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2GB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|avi|mkv|mov|webm|flv|wmv/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mime = file.mimetype.startsWith('video/');
    if (ext || mime) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  },
});

// Lecture CRUD routes
router.get('/', protect, getLectures);
router.get('/subject/:subjectId', protect, getLecturesBySubject);
router.post('/upload', protect, upload.single('video'), uploadLecture);
router.post('/:lectureId/process', protect, processLecture);
router.get('/:lectureId/status', protect, getLectureStatus);
router.get('/:lectureId/notes', protect, getLectureNotes);
router.get('/:lectureId/transcript', protect, getLectureTranscript);
router.get('/:lectureId/topics', protect, getLectureTopics);
router.get('/:lectureId/translations/:language', protect, getTranslation);
router.get('/:lectureId/data/:filename', protect, getLectureData);
router.delete('/:lectureId', protect, deleteLecture);

// Chat route
router.post('/:lectureId/chat', protect, chatWithLecture);

export default router;
