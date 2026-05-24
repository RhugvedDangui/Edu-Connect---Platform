import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createSubject, getSubjectsByClassroom, getSubject,
  updateSubject, deleteSubject, assignTeacher,
  joinSubject, updateSubjectEnrollment, getSubjectPendingRequests,
  getSubjectEnrollments, getMySubjectEnrollments, leaveSubject,
  getAvailableSubjects,
} from '../controllers/subjectController.js';

const router = express.Router();

// Student enrollment routes (order matters — before /:id)
router.get('/available-for-enrollment', protect, getAvailableSubjects);
router.get('/my-enrollments', protect, getMySubjectEnrollments);
router.get('/pending-requests', protect, authorize('teacher', 'sub_admin', 'admin'), getSubjectPendingRequests);
router.put('/enrollment/:enrollmentId', protect, authorize('teacher', 'sub_admin', 'admin'), updateSubjectEnrollment);

router.get('/classroom/:classroomId', protect, getSubjectsByClassroom);
router.post('/', protect, authorize('sub_admin', 'admin'), createSubject);
router.get('/:id', protect, getSubject);
router.put('/:id', protect, authorize('sub_admin', 'admin'), updateSubject);
router.delete('/:id', protect, authorize('sub_admin', 'admin'), deleteSubject);
router.post('/:id/teachers', protect, authorize('sub_admin', 'admin'), assignTeacher);
router.post('/:id/join', protect, joinSubject);
router.get('/:id/enrollments', protect, getSubjectEnrollments);
router.delete('/:id/leave', protect, leaveSubject);

export default router;
