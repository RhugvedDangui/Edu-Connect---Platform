import Subject from '../models/Subject.js';
import SubjectTeacher from '../models/SubjectTeacher.js';
import SubjectEnrollment from '../models/SubjectEnrollment.js';
import ClassMembership from '../models/ClassMembership.js';

// @desc    Create a subject for a classroom
export const createSubject = async (req, res) => {
  try {
    const subject = await Subject.create(req.body);
    // Auto-assign creator as primary teacher
    await SubjectTeacher.create({
      subjectId: subject._id,
      userId: req.user.id,
      role: 'primary',
    });
    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating subject', error: error.message });
  }
};

// @desc    Get subjects for a classroom
export const getSubjectsByClassroom = async (req, res) => {
  try {
    const subjects = await Subject.find({
      classroomId: req.params.classroomId,
      isActive: true,
    }).populate('courseSubjectId', 'name code credits type');

    // Get teacher info for each subject
    const subjectsWithTeachers = await Promise.all(
      subjects.map(async (subject) => {
        const teachers = await SubjectTeacher.find({ subjectId: subject._id })
          .populate('userId', 'firstName lastName email');
        return { ...subject.toObject(), teachers };
      })
    );

    res.status(200).json({ success: true, data: subjectsWithTeachers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching subjects' });
  }
};

// @desc    Get single subject
export const getSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('classroomId', 'name code')
      .populate('courseSubjectId', 'name code credits type semester');

    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    const teachers = await SubjectTeacher.find({ subjectId: subject._id })
      .populate('userId', 'firstName lastName email');

    res.status(200).json({ success: true, data: { ...subject.toObject(), teachers } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching subject' });
  }
};

// @desc    Update subject
export const updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.status(200).json({ success: true, data: subject });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating subject' });
  }
};

// @desc    Delete subject (soft)
export const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.status(200).json({ success: true, message: 'Subject deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting subject' });
  }
};

// @desc    Assign teacher to subject
export const assignTeacher = async (req, res) => {
  try {
    const assignment = await SubjectTeacher.create({
      subjectId: req.params.id,
      userId: req.body.userId,
      role: req.body.role || 'co_teacher',
    });
    res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Teacher already assigned' });
    }
    res.status(500).json({ success: false, message: 'Error assigning teacher' });
  }
};

// ═══════════════════════════════════════════════════════
//  SUBJECT ENROLLMENT — student join / teacher approve
// ═══════════════════════════════════════════════════════

// @desc    Student requests to join a subject (must be approved member of the classroom)
// @route   POST /api/subjects/:id/join
export const joinSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    // Make sure student is an approved member of the classroom this subject belongs to
    const classMember = await ClassMembership.findOne({
      classroomId: subject.classroomId,
      userId: req.user.id,
      status: 'approved',
      role: 'student',
    });
    if (!classMember) {
      return res.status(403).json({
        success: false,
        message: 'You must be an approved member of the course classroom first',
      });
    }

    // Check existing enrollment
    const existing = await SubjectEnrollment.findOne({
      subjectId: subject._id,
      userId: req.user.id,
    });
    if (existing) {
      if (existing.status === 'approved') {
        return res.status(400).json({ success: false, message: 'Already enrolled in this subject' });
      }
      if (existing.status === 'pending') {
        return res.status(400).json({ success: false, message: 'Join request already pending' });
      }
      // If rejected/removed, allow re-request
      if (existing.status === 'rejected' || existing.status === 'removed') {
        existing.status = 'pending';
        existing.requestMessage = req.body.message || '';
        existing.reviewedBy = undefined;
        existing.joinedAt = undefined;
        await existing.save();
        return res.status(201).json({
          success: true,
          message: 'Join request re-sent — waiting for teacher approval',
          data: existing,
        });
      }
    }

    const enrollment = await SubjectEnrollment.create({
      subjectId: subject._id,
      userId: req.user.id,
      requestMessage: req.body.message || '',
    });

    res.status(201).json({
      success: true,
      message: 'Join request sent — waiting for teacher approval',
      data: enrollment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already associated with this subject' });
    }
    res.status(500).json({ success: false, message: 'Error joining subject', error: error.message });
  }
};

// @desc    Teacher approves/rejects a subject enrollment
// @route   PUT /api/subjects/enrollment/:enrollmentId
export const updateSubjectEnrollment = async (req, res) => {
  try {
    const { status } = req.body; // 'approved' or 'rejected'
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    const enrollment = await SubjectEnrollment.findById(req.params.enrollmentId);
    if (!enrollment) return res.status(404).json({ success: false, message: 'Enrollment not found' });

    // Verify current user is a teacher of this subject
    const isTeacher = await SubjectTeacher.findOne({
      subjectId: enrollment.subjectId,
      userId: req.user.id,
    });
    if (!isTeacher && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only subject teachers can manage enrollments' });
    }

    enrollment.status = status;
    enrollment.reviewedBy = req.user.id;
    if (status === 'approved') enrollment.joinedAt = new Date();
    await enrollment.save();

    res.status(200).json({ success: true, data: enrollment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating enrollment' });
  }
};

// @desc    Get pending enrollment requests for subjects the teacher teaches
// @route   GET /api/subjects/pending-requests
export const getSubjectPendingRequests = async (req, res) => {
  try {
    // Find subjects this teacher teaches
    const teacherAssignments = await SubjectTeacher.find({ userId: req.user.id });
    const subjectIds = teacherAssignments.map((a) => a.subjectId);

    const pending = await SubjectEnrollment.find({
      subjectId: { $in: subjectIds },
      status: 'pending',
    })
      .populate('userId', 'firstName lastName email rollNumber')
      .populate({
        path: 'subjectId',
        select: 'name code classroomId',
        populate: { path: 'classroomId', select: 'name code year' },
      });

    res.status(200).json({ success: true, data: pending });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching pending requests' });
  }
};

// @desc    Get enrollments for a subject (teacher view)
// @route   GET /api/subjects/:id/enrollments
export const getSubjectEnrollments = async (req, res) => {
  try {
    const enrollments = await SubjectEnrollment.find({
      subjectId: req.params.id,
    })
      .populate('userId', 'firstName lastName email rollNumber')
      .populate('reviewedBy', 'firstName lastName');

    res.status(200).json({ success: true, data: enrollments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching enrollments' });
  }
};

// @desc    Get subjects a student is enrolled in (across all classrooms)
// @route   GET /api/subjects/my-enrollments
export const getMySubjectEnrollments = async (req, res) => {
  try {
    const enrollments = await SubjectEnrollment.find({
      userId: req.user.id,
    }).populate({
      path: 'subjectId',
      select: 'name code credits classroomId',
      populate: {
        path: 'classroomId',
        select: 'name code year',
        populate: { path: 'courseId', select: 'name code' },
      },
    });

    // Attach teachers for each enrolled subject
    const result = await Promise.all(
      enrollments.map(async (e) => {
        const teachers = await SubjectTeacher.find({ subjectId: e.subjectId._id })
          .populate('userId', 'firstName lastName');
        return {
          ...e.toObject(),
          teachers: teachers.map((t) => ({
            _id: t.userId._id,
            firstName: t.userId.firstName,
            lastName: t.userId.lastName,
            role: t.role,
          })),
        };
      })
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching enrollments' });
  }
};

// @desc    Student leaves a subject
// @route   DELETE /api/subjects/:id/leave
export const leaveSubject = async (req, res) => {
  try {
    const result = await SubjectEnrollment.findOneAndDelete({
      subjectId: req.params.id,
      userId: req.user.id,
    });
    if (!result) return res.status(404).json({ success: false, message: 'Enrollment not found' });
    res.status(200).json({ success: true, message: 'Left subject successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error leaving subject' });
  }
};

// @desc    Get elective & open-elective subjects available for a student to enrol in
// @route   GET /api/subjects/available-for-enrollment
export const getAvailableSubjects = async (req, res) => {
  try {
    // 1. Find classrooms where the student is an approved member
    const memberships = await ClassMembership.find({
      userId: req.user.id,
      role: 'student',
      status: 'approved',
    });
    const classroomIds = memberships.map((m) => m.classroomId);

    if (classroomIds.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    // 2. Get elective + open_elective subjects in those classrooms
    const subjects = await Subject.find({
      classroomId: { $in: classroomIds },
      type: { $in: ['elective', 'open_elective'] },
      isActive: true,
      isArchived: false,
    })
      .populate({
        path: 'classroomId',
        select: 'name code year courseId',
        populate: {
          path: 'courseId',
          select: 'name code departmentId',
          populate: { path: 'departmentId', select: 'name code' },
        },
      })
      .lean();

    // 3. Get existing enrollments for these subjects
    const subjectIds = subjects.map((s) => s._id);
    const enrollments = await SubjectEnrollment.find({
      subjectId: { $in: subjectIds },
      userId: req.user.id,
    });
    const enrollmentMap = {};
    enrollments.forEach((e) => {
      enrollmentMap[e.subjectId.toString()] = e.status;
    });

    // 4. Get teachers for each subject
    const teacherAssignments = await SubjectTeacher.find({
      subjectId: { $in: subjectIds },
    }).populate('userId', 'firstName lastName');

    const teacherMap = {};
    teacherAssignments.forEach((t) => {
      const sid = t.subjectId.toString();
      if (!teacherMap[sid]) teacherMap[sid] = [];
      teacherMap[sid].push({
        _id: t.userId._id,
        firstName: t.userId.firstName,
        lastName: t.userId.lastName,
        role: t.role,
      });
    });

    // 5. Enrich subjects with enrollment status and teachers
    const result = subjects.map((s) => ({
      ...s,
      enrollmentStatus: enrollmentMap[s._id.toString()] || null,
      teachers: teacherMap[s._id.toString()] || [],
    }));

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching available subjects', error: error.message });
  }
};
