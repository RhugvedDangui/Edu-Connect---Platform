import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createAssignment, getAssignmentsBySubject, getAssignment,
  updateAssignment, deleteAssignment, submitAssignment,
  gradeSubmission, getSubmissions,
} from '../controllers/assignmentController.js';

const router = express.Router();

router.get('/subject/:subjectId', protect, getAssignmentsBySubject);
router.post('/', protect, authorize('teacher', 'admin'), createAssignment);
router.get('/:id', protect, getAssignment);
router.put('/:id', protect, authorize('teacher', 'admin'), updateAssignment);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteAssignment);
router.post('/:id/submit', protect, submitAssignment);
router.get('/:id/submissions', protect, authorize('teacher', 'admin'), getSubmissions);
router.put('/submissions/:submissionId/grade', protect, authorize('teacher', 'admin'), gradeSubmission);

export default router;
