import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  submitRoleRequest, getRoleRequests, getMyRoleRequest, reviewRoleRequest,
} from '../controllers/roleRequestController.js';

const router = express.Router();

router.post('/', protect, submitRoleRequest);
router.get('/my', protect, getMyRoleRequest);
router.get('/', protect, authorize('admin'), getRoleRequests);
router.put('/:id', protect, authorize('admin'), reviewRoleRequest);

export default router;
