import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { getCourses, createCourse, updateCourse, deleteCourse } from '../controllers/courseController.js';

const router = express.Router();

router.get('/', protect, getCourses);
router.post('/', protect, authorize('admin'), createCourse);
router.put('/:id', protect, authorize('admin'), updateCourse);
router.delete('/:id', protect, authorize('admin'), deleteCourse);

export default router;
