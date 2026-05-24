import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Lecture from '../models/Lecture.js';
import LectureTopic from '../models/LectureTopic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base data directory for uploads (videos stay on Node side)
const DATA_DIR = path.join(__dirname, '..', 'data', 'lectures');

// Python Processing Server URL
const PYTHON_SERVER = process.env.PYTHON_SERVER_URL || 'http://localhost:8000';

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper: Generate lecture ID
const generateLectureId = () => {
  return `lecture_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
};

// Helper: Call Python server via HTTP
const callPython = async (endpoint, options = {}) => {
  const url = `${PYTHON_SERVER}${endpoint}`;
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || data.message || `Python server error: ${response.status}`);
  }
  return data;
};

// @desc    Upload a lecture video
// @route   POST /api/lectures/upload
// @access  Private
export const uploadLecture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No video file uploaded' });
    }

    const lectureId = generateLectureId();
    const lectureDir = path.join(DATA_DIR, lectureId);
    fs.mkdirSync(lectureDir, { recursive: true });
    fs.mkdirSync(path.join(lectureDir, 'translations'), { recursive: true });
    fs.mkdirSync(path.join(lectureDir, 'diagrams'), { recursive: true });

    // Move uploaded file to lecture directory
    const videoPath = path.join(lectureDir, 'original_video' + path.extname(req.file.originalname));
    fs.renameSync(req.file.path, videoPath);

    // Auto-derive a clean title from the filename
    const autoTitle = req.file.originalname
      .replace(/\.[^/.]+$/, '')          // remove extension
      .replace(/[_-]+/g, ' ')              // underscores/hyphens to spaces
      .replace(/\s+/g, ' ')               // collapse whitespace
      .trim();

    const lecture = await Lecture.create({
      lectureId,
      title: req.body.title || autoTitle || req.file.originalname,
      userId: req.user.id,
      textbookId: req.body.textbookId || '',
      status: 'uploaded',
      progress: 0,
      videoPath,
    });

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      data: lecture,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Upload failed', error: error.message });
  }
};

// @desc    Get lectures for a specific subject
// @route   GET /api/lectures/subject/:subjectId
// @access  Private
export const getLecturesBySubject = async (req, res) => {
  try {
    const lectures = await Lecture.find({ subjectId: req.params.subjectId })
      .populate('createdBy', 'firstName lastName email')
      .sort({ lectureNumber: -1 });

    res.json({ success: true, data: lectures });
  } catch (error) {
    console.error('Get lectures by subject error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch lectures', error: error.message });
  }
};

// @desc    Start processing a lecture
// @route   POST /api/lectures/:lectureId/process
// @access  Private
export const processLecture = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    if (lecture.status !== 'uploaded' && lecture.status !== 'failed') {
      return res.status(400).json({
        success: false,
        message: `Cannot process: lecture is currently ${lecture.status}`,
      });
    }

    // Resolve videoPath to absolute
    let videoAbsPath = lecture.videoPath;
    if (videoAbsPath && !path.isAbsolute(videoAbsPath)) {
      videoAbsPath = path.resolve(__dirname, '..', videoAbsPath);
    }

    if (!videoAbsPath || !fs.existsSync(videoAbsPath)) {
      return res.status(400).json({
        success: false,
        message: 'Video file not found. Please ensure a video has been uploaded for this lecture.',
      });
    }

    const languages = req.body.languages || 'hindi,tamil,telugu,kannada,marathi';
    const pyLectureId = lecture._id.toString();

    // Update status
    lecture.status = 'processing';
    lecture.progress = 5;
    await lecture.save();

    // Call Python processing server via HTTP API
    try {
      await callPython('/api/process', {
        method: 'POST',
        body: JSON.stringify({
          lectureId: pyLectureId,
          videoPath: videoAbsPath,
          textbookId: req.body.textbookId || '',
          languages,
        }),
      });
    } catch (pyErr) {
      lecture.status = 'failed';
      lecture.errorMessage = `Python server error: ${pyErr.message}`;
      await lecture.save();
      return res.status(500).json({
        success: false,
        message: 'Failed to start processing on Python server',
        error: pyErr.message,
      });
    }

    // Start background polling to sync status from Python server to MongoDB
    pollPythonStatus(pyLectureId, lecture._id);

    res.status(200).json({
      success: true,
      message: 'Processing started',
      data: { lectureId: pyLectureId, status: 'processing' },
    });
  } catch (error) {
    console.error('Process error:', error);
    res.status(500).json({ success: false, message: 'Failed to start processing', error: error.message });
  }
};

// Background polling: periodically check Python server for status updates
function pollPythonStatus(pyLectureId, mongoId) {
  const interval = setInterval(async () => {
    try {
      const pyStatus = await callPython(`/api/status/${pyLectureId}`);
      const statusData = pyStatus.data;

      const lecture = await Lecture.findById(mongoId);
      if (!lecture) {
        clearInterval(interval);
        return;
      }

      // Update lecture in DB
      if (statusData.status) {
        lecture.status = statusData.status;
        lecture.progress = statusData.progress || lecture.progress;
      }

      if (statusData.status === 'completed') {
        // Fetch the result from Python server
        try {
          const resultRes = await callPython(`/api/lectures/${pyLectureId}/result`);
          const result = resultRes.data;

          lecture.status = 'completed';
          lecture.progress = 100;
        } catch (e) {
          console.error(`Error fetching result for ${pyLectureId}:`, e.message);
        }
        clearInterval(interval);
      }

      if (statusData.status === 'failed') {
        lecture.status = 'failed';
        lecture.errorMessage = statusData.message || 'Processing failed';
        clearInterval(interval);
      }

      await lecture.save();
    } catch (err) {
      // Python server might be temporarily unreachable, keep polling
      console.error(`Polling error for ${pyLectureId}:`, err.message);
    }
  }, 5000); // Poll every 5 seconds

  // Safety timeout: stop polling after 2 hours
  setTimeout(() => clearInterval(interval), 2 * 60 * 60 * 1000);
}

// @desc    Get processing status
// @route   GET /api/lectures/:lectureId/status
// @access  Private
export const getLectureStatus = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    const pyLectureId = lecture._id.toString();

    // Try to get real-time status from Python server
    let processingStatus = null;
    try {
      const pyStatus = await callPython(`/api/status/${pyLectureId}`);
      processingStatus = pyStatus.data;

      // Sync DB with latest Python status
      if (processingStatus.status && processingStatus.status !== lecture.status) {
        lecture.status = processingStatus.status;
        lecture.progress = processingStatus.progress || lecture.progress;
        if (processingStatus.status === 'failed') {
          lecture.errorMessage = processingStatus.message;
        }
        await lecture.save();
      }
    } catch (e) {
      // Python server not available, use DB status
    }

    res.status(200).json({
      success: true,
      data: {
        ...lecture.toObject(),
        processingDetail: processingStatus,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching status', error: error.message });
  }
};

// @desc    Get all lectures for user
// @route   GET /api/lectures
// @access  Private
export const getLectures = async (req, res) => {
  try {
    const lectures = await Lecture.find({ createdBy: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: lectures });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching lectures', error: error.message });
  }
};

// @desc    Get lecture notes
// @route   GET /api/lectures/:lectureId/notes
// @access  Private
export const getLectureNotes = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    try {
      const pyRes = await callPython(`/api/lectures/${lecture._id.toString()}/notes`);
      return res.status(200).json(pyRes);
    } catch (e) {
      return res.status(404).json({ success: false, message: 'Notes not yet generated' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching notes', error: error.message });
  }
};

// @desc    Get lecture transcript
// @route   GET /api/lectures/:lectureId/transcript
// @access  Private
export const getLectureTranscript = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    try {
      const pyRes = await callPython(`/api/lectures/${lecture._id.toString()}/transcript`);
      return res.status(200).json(pyRes);
    } catch (e) {
      return res.status(404).json({ success: false, message: 'Transcript not yet generated' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching transcript', error: error.message });
  }
};

// @desc    Get segmented topics
// @route   GET /api/lectures/:lectureId/topics
// @access  Private
export const getLectureTopics = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    const topics = await LectureTopic.find({ lectureId: lecture._id }).sort({ order: 1 });
    
    if (topics.length === 0 && lecture.status !== 'completed') {
      return res.status(404).json({ success: false, message: 'Topics not yet segmented' });
    }

    return res.status(200).json({ success: true, data: topics });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching topics', error: error.message });
  }
};

// @desc    Get translated notes
// @route   GET /api/lectures/:lectureId/translations/:language
// @access  Private
export const getTranslation = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    try {
      const pyRes = await callPython(`/api/lectures/${lecture._id.toString()}/translations/${req.params.language}`);
      return res.status(200).json(pyRes);
    } catch (e) {
      return res.status(404).json({
        success: false,
        message: `Translation for ${req.params.language} not available`,
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching translation', error: error.message });
  }
};

// @desc    Get lecture data files (visuals, merged content etc.)
// @route   GET /api/lectures/:lectureId/data/:filename
// @access  Private
export const getLectureData = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    const allowedFiles = [
      'visuals.json',
      'merged_content.json',
      'diarization.json',
      'topic_textbook_mapping.json',
      'transcript_clean.txt',
    ];

    const filename = req.params.filename;
    if (!allowedFiles.includes(filename)) {
      return res.status(400).json({ success: false, message: 'File not allowed' });
    }

    try {
      const pyRes = await callPython(`/api/lectures/${lecture._id.toString()}/data/${filename}`);
      return res.status(200).json(pyRes);
    } catch (e) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching data', error: error.message });
  }
};

// @desc    Delete a lecture
// @route   DELETE /api/lectures/:lectureId
// @access  Private
export const deleteLecture = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    const pyLectureId = lecture._id.toString();

    // Delete files from Node side (uploaded videos)
    const lectureDir = path.join(DATA_DIR, pyLectureId);
    if (fs.existsSync(lectureDir)) {
      fs.rmSync(lectureDir, { recursive: true, force: true });
    }

    // Also delete from Python server
    try {
      await callPython(`/api/lectures/${pyLectureId}`, { method: 'DELETE' });
    } catch (e) {
      // Python server might not have the data, ignore
    }

    await Lecture.deleteOne({ _id: lecture._id });

    res.status(200).json({ success: true, message: 'Lecture deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting lecture', error: error.message });
  }
};
