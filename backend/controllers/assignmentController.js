import Assignment from '../models/Assignment.js';
import AssignmentSubmission from '../models/AssignmentSubmission.js';

// @desc    Create assignment
export const createAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating assignment', error: error.message });
  }
};

// @desc    Get assignments for a subject
export const getAssignmentsBySubject = async (req, res) => {
  try {
    const assignments = await Assignment.find({ subjectId: req.params.subjectId })
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    // If student, include their submission status
    if (req.user.role === 'student') {
      const enriched = await Promise.all(
        assignments.map(async (a) => {
          const submission = await AssignmentSubmission.findOne({
            assignmentId: a._id,
            studentId: req.user.id,
          });
          return { ...a.toObject(), mySubmission: submission };
        })
      );
      return res.status(200).json({ success: true, data: enriched });
    }

    res.status(200).json({ success: true, data: assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching assignments' });
  }
};

// @desc    Get single assignment
export const getAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('createdBy', 'firstName lastName');
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });
    res.status(200).json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching assignment' });
  }
};

// @desc    Update assignment
export const updateAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });
    res.status(200).json({ success: true, data: assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating assignment' });
  }
};

// @desc    Delete assignment
export const deleteAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });
    await AssignmentSubmission.deleteMany({ assignmentId: assignment._id });
    res.status(200).json({ success: true, message: 'Assignment deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting assignment' });
  }
};

// @desc    Submit assignment (student)
export const submitAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const isLate = assignment.dueDate && new Date() > assignment.dueDate;
    if (isLate && !assignment.allowLateSubmission) {
      return res.status(400).json({ success: false, message: 'Late submissions not allowed' });
    }

    let submission = await AssignmentSubmission.findOne({
      assignmentId: assignment._id,
      studentId: req.user.id,
    });

    if (submission) {
      submission.content = req.body.content;
      submission.attachments = req.body.attachments || [];
      submission.submittedAt = new Date();
      submission.isLate = isLate;
      submission.status = 'submitted';
      submission.submissionCount += 1;
      await submission.save();
    } else {
      submission = await AssignmentSubmission.create({
        assignmentId: assignment._id,
        studentId: req.user.id,
        content: req.body.content,
        attachments: req.body.attachments || [],
        isLate,
        status: 'submitted',
      });
    }

    res.status(201).json({ success: true, data: submission });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error submitting assignment', error: error.message });
  }
};

// @desc    Grade submission (teacher)
export const gradeSubmission = async (req, res) => {
  try {
    const { grade, feedback } = req.body;
    const submission = await AssignmentSubmission.findByIdAndUpdate(
      req.params.submissionId,
      {
        grade,
        feedback,
        gradedBy: req.user.id,
        gradedAt: new Date(),
        status: 'graded',
      },
      { new: true }
    );
    if (!submission) return res.status(404).json({ success: false, message: 'Submission not found' });
    res.status(200).json({ success: true, data: submission });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error grading submission' });
  }
};

// @desc    Get submissions for an assignment (teacher)
export const getSubmissions = async (req, res) => {
  try {
    const submissions = await AssignmentSubmission.find({ assignmentId: req.params.id })
      .populate('studentId', 'firstName lastName email rollNumber');
    res.status(200).json({ success: true, data: submissions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching submissions' });
  }
};
