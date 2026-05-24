import express from 'express';
import { login, getMe, updateProfile, changePassword, getTeachers, removeTeacher, createTeacher, getAdminSemesterOverview } from '../controllers/authController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);
router.get('/teachers', protect, authorize('admin'), getTeachers);
router.post('/create-teacher', protect, authorize('admin'), createTeacher);
router.delete('/remove-teacher/:id', protect, authorize('admin'), removeTeacher);
router.get('/admin/semester-overview', protect, authorize('admin'), getAdminSemesterOverview);

export default router;
