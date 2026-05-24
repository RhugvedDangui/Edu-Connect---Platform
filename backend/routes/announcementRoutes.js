import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createAnnouncement, getAnnouncementsByClassroom,
  updateAnnouncement, deleteAnnouncement,
} from '../controllers/announcementController.js';

const router = express.Router();

router.get('/classroom/:classroomId', protect, getAnnouncementsByClassroom);
router.post('/', protect, authorize('teacher', 'admin'), createAnnouncement);
router.put('/:id', protect, authorize('teacher', 'admin'), updateAnnouncement);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteAnnouncement);

export default router;
