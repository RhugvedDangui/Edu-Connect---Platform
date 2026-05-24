import Department from '../models/Department.js';

// @desc    Get all departments
export const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true }).populate('hodId', 'firstName lastName email');
    res.status(200).json({ success: true, data: departments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching departments' });
  }
};

// @desc    Create department
export const createDepartment = async (req, res) => {
  try {
    const department = await Department.create(req.body);
    res.status(201).json({ success: true, data: department });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Department code already exists' });
    }
    res.status(500).json({ success: false, message: 'Error creating department' });
  }
};

// @desc    Update department
export const updateDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!department) return res.status(404).json({ success: false, message: 'Department not found' });
    res.status(200).json({ success: true, data: department });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating department' });
  }
};

// @desc    Delete department
export const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!department) return res.status(404).json({ success: false, message: 'Department not found' });
    res.status(200).json({ success: true, message: 'Department deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting department' });
  }
};
