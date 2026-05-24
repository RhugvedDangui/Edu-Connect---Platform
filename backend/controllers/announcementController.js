import Announcement from '../models/Announcement.js';

// @desc    Create announcement
export const createAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating announcement', error: error.message });
  }
};

// @desc    Get announcements for a classroom
export const getAnnouncementsByClassroom = async (req, res) => {
  try {
    const announcements = await Announcement.find({ classroomId: req.params.classroomId })
      .populate('createdBy', 'firstName lastName')
      .populate('subjectId', 'name code')
      .sort({ isPinned: -1, createdAt: -1 });

    res.status(200).json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching announcements' });
  }
};

// @desc    Update announcement
export const updateAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found' });
    res.status(200).json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating announcement' });
  }
};

// @desc    Delete announcement
export const deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
    if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found' });
    res.status(200).json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting announcement' });
  }
};
