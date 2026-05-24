import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createClassroom, getMyClassrooms, getClassroom, joinClassroom,
  leaveClassroom, getClassroomMembers, updateMembership,
  updateClassroom, archiveClassroom, getAvailableClassrooms, getPendingRequests,
} from '../controllers/classroomController.js';

const router = express.Router();

router.get('/available', protect, getAvailableClassrooms);
router.get('/my', protect, getMyClassrooms);
router.get('/pending-requests', protect, authorize('teacher', 'sub_admin', 'admin'), getPendingRequests);
router.post('/', protect, authorize('sub_admin', 'admin'), createClassroom);
router.post('/join', protect, joinClassroom);
router.get('/:id', protect, getClassroom);
router.put('/:id', protect, authorize('sub_admin', 'admin'), updateClassroom);
router.put('/:id/archive', protect, authorize('sub_admin', 'admin'), archiveClassroom);
router.delete('/:id/leave', protect, leaveClassroom);
router.get('/:id/members', protect, getClassroomMembers);
router.put('/membership/:membershipId', protect, authorize('teacher', 'sub_admin', 'admin'), updateMembership);

export default router;
