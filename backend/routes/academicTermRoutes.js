import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  getAcademicTerms, getCurrentTerm, createAcademicTerm,
  updateAcademicTerm, deleteAcademicTerm,
} from '../controllers/academicTermController.js';

const router = express.Router();

router.get('/', protect, getAcademicTerms);
router.get('/current', protect, getCurrentTerm);
router.post('/', protect, authorize('admin'), createAcademicTerm);
router.put('/:id', protect, authorize('admin'), updateAcademicTerm);
router.delete('/:id', protect, authorize('admin'), deleteAcademicTerm);

export default router;
