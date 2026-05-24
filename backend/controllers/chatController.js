import Lecture from '../models/Lecture.js';

// Python Processing Server URL
const PYTHON_SERVER = process.env.PYTHON_SERVER_URL || 'http://localhost:8000';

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

// @desc    Chat with AI about a lecture (dual-mode)
// @route   POST /api/lectures/:lectureId/chat
// @access  Private
export const chatWithLecture = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found' });
    }

    if (lecture.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Lecture processing must be complete before chatting',
      });
    }

    const { question, mode, history } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, message: 'Question is required' });
    }

    // Forward chat request to Python server
    const pyRes = await callPython(`/api/lectures/${lecture._id.toString()}/chat`, {
      method: 'POST',
      body: JSON.stringify({ question, mode: mode || null, history: history || [] }),
    });

    res.status(200).json({
      success: true,
      data: pyRes.data,
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ success: false, message: 'Chat failed', error: error.message });
  }
};
