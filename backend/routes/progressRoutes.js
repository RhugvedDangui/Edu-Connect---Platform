import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getProgress, getTopicMastery, updateLectureProgress,
  getLectureProgress, getDashboardAnalytics, logActivity,
} from '../controllers/progressController.js';

const router = express.Router();

router.get('/dashboard', protect, getDashboardAnalytics);
router.get('/lectures', protect, getLectureProgress);
router.put('/lectures/:lectureId', protect, updateLectureProgress);
router.get('/mastery', protect, getTopicMastery);
router.get('/mastery/:studentId', protect, getTopicMastery);
router.get('/:subjectId', protect, getProgress);
router.get('/:subjectId/:studentId', protect, getProgress);
router.post('/activity', protect, logActivity);

export default router;
