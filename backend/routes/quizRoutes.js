import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createQuiz, getQuizzesBySubject, getQuiz, addQuestions,
  updateQuiz, deleteQuiz, submitAttempt, getQuizResults,
} from '../controllers/quizController.js';

const router = express.Router();

router.get('/subject/:subjectId', protect, getQuizzesBySubject);
router.post('/', protect, authorize('teacher', 'admin'), createQuiz);
router.get('/:id', protect, getQuiz);
router.put('/:id', protect, authorize('teacher', 'admin'), updateQuiz);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteQuiz);
router.post('/:id/questions', protect, authorize('teacher', 'admin'), addQuestions);
router.post('/:id/attempt', protect, submitAttempt);
router.get('/:id/results', protect, getQuizResults);

export default router;
