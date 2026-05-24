import AcademicTerm from '../models/AcademicTerm.js';

// @desc    Get all academic terms
export const getAcademicTerms = async (req, res) => {
  try {
    const terms = await AcademicTerm.find().sort({ year: -1, semester: -1 });
    res.status(200).json({ success: true, data: terms });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching academic terms' });
  }
};

// @desc    Get current academic term
export const getCurrentTerm = async (req, res) => {
  try {
    const term = await AcademicTerm.findOne({ isCurrent: true });
    if (!term) return res.status(404).json({ success: false, message: 'No current term set' });
    res.status(200).json({ success: true, data: term });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching current term' });
  }
};

// @desc    Create academic term
export const createAcademicTerm = async (req, res) => {
  try {
    const term = await AcademicTerm.create(req.body);
    res.status(201).json({ success: true, data: term });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'This year/semester combination already exists' });
    }
    res.status(500).json({ success: false, message: 'Error creating academic term', error: error.message });
  }
};

// @desc    Update academic term
export const updateAcademicTerm = async (req, res) => {
  try {
    // If setting as current, unset all others
    if (req.body.isCurrent) {
      await AcademicTerm.updateMany({}, { isCurrent: false });
    }
    const term = await AcademicTerm.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!term) return res.status(404).json({ success: false, message: 'Academic term not found' });
    res.status(200).json({ success: true, data: term });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating academic term' });
  }
};

// @desc    Delete academic term
export const deleteAcademicTerm = async (req, res) => {
  try {
    const term = await AcademicTerm.findByIdAndDelete(req.params.id);
    if (!term) return res.status(404).json({ success: false, message: 'Academic term not found' });
    res.status(200).json({ success: true, message: 'Academic term deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting academic term' });
  }
};
