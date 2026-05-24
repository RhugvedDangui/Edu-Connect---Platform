import RoleRequest from '../models/RoleRequest.js';
import User from '../models/User.js';

// @desc    Submit role request (student wants to become teacher)
export const submitRoleRequest = async (req, res) => {
  try {
    // Check if already has a pending request
    const existing = await RoleRequest.findOne({ userId: req.user.id, status: 'pending' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already have a pending role request' });
    }

    const request = await RoleRequest.create({
      userId: req.user.id,
      requestedRole: 'teacher',
      justification: req.body.justification,
      documents: req.body.documents || [],
    });

    res.status(201).json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error submitting request', error: error.message });
  }
};

// @desc    Get all role requests (admin)
export const getRoleRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const requests = await RoleRequest.find(filter)
      .populate('userId', 'firstName lastName email role')
      .populate('reviewedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching requests' });
  }
};

// @desc    Get my role request status
export const getMyRoleRequest = async (req, res) => {
  try {
    const request = await RoleRequest.findOne({ userId: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching request' });
  }
};

// @desc    Review role request (admin)
export const reviewRoleRequest = async (req, res) => {
  try {
    const { status, reviewNote } = req.body; // 'approved' or 'rejected'

    const request = await RoleRequest.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewNote,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
      },
      { new: true }
    );

    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    // If approved, update user role
    if (status === 'approved') {
      await User.findByIdAndUpdate(request.userId, { role: 'teacher' });
    } else if (status === 'rejected') {
      // If user was pending_teacher, revert to student
      const user = await User.findById(request.userId);
      if (user && user.role === 'pending_teacher') {
        user.role = 'student';
        await user.save({ validateBeforeSave: false });
      }
    }

    res.status(200).json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error reviewing request' });
  }
};
