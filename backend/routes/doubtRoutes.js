import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createDoubt, getDoubtsBySubject, getDoubt,
  replyToDoubt, voteDoubt, resolveDoubt,
} from '../controllers/doubtController.js';

const router = express.Router();

router.get('/subject/:subjectId', protect, getDoubtsBySubject);
router.post('/', protect, createDoubt);
router.get('/:id', protect, getDoubt);
router.post('/:id/reply', protect, replyToDoubt);
router.post('/:id/vote', protect, voteDoubt);
router.put('/:id/resolve', protect, resolveDoubt);

export default router;
