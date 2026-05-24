import Classroom from '../models/Classroom.js';
import ClassMembership from '../models/ClassMembership.js';
import Subject from '../models/Subject.js';
import SubjectTeacher from '../models/SubjectTeacher.js';

// @desc    Get all available classrooms a student can browse / join
export const getAvailableClassrooms = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ isArchived: false })
      .populate('courseId', 'name code')
      .populate('academicTermId', 'name year semester')
      .populate('createdBy', 'firstName lastName')
      .sort({ year: 1 });

    // Attach member counts + user's membership status
    const result = await Promise.all(
      classrooms.map(async (c) => {
        const studentCount = await ClassMembership.countDocuments({
          classroomId: c._id,
          status: 'approved',
          role: 'student',
        });
        const existing = await ClassMembership.findOne({
          classroomId: c._id,
          userId: req.user.id,
        });

        // Get teachers of the classroom
        const teacherMembers = await ClassMembership.find({
          classroomId: c._id,
          role: 'teacher',
          status: 'approved',
        }).populate('userId', 'firstName lastName');

        return {
          ...c.toObject(),
          studentCount,
          teachers: teacherMembers.map((m) => ({
            _id: m.userId._id,
            firstName: m.userId.firstName,
            lastName: m.userId.lastName,
          })),
          userStatus: existing ? existing.status : null,
        };
      })
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching classrooms' });
  }
};

// @desc    Get pending join requests for classrooms the teacher manages
export const getPendingRequests = async (req, res) => {
  try {
    // Find classrooms where the current user is a teacher
    const teacherMemberships = await ClassMembership.find({
      userId: req.user.id,
      role: 'teacher',
      status: 'approved',
    });
    const classroomIds = teacherMemberships.map((m) => m.classroomId);

    const pending = await ClassMembership.find({
      classroomId: { $in: classroomIds },
      status: 'pending',
      role: 'student',
    })
      .populate('userId', 'firstName lastName email rollNumber')
      .populate({
        path: 'classroomId',
        select: 'name code year',
        populate: { path: 'courseId', select: 'name code' },
      });

    res.status(200).json({ success: true, data: pending });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching pending requests' });
  }
};

// @desc    Create a classroom
export const createClassroom = async (req, res) => {
  try {
    const classroom = await Classroom.create({ ...req.body, createdBy: req.user.id });
    // Auto-add creator as teacher member
    await ClassMembership.create({
      classroomId: classroom._id,
      userId: req.user.id,
      role: 'teacher',
      status: 'approved',
      requestedBy: 'teacher',
      joinedAt: new Date(),
    });
    res.status(201).json({ success: true, data: classroom });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Classroom with this configuration already exists' });
    }
    res.status(500).json({ success: false, message: 'Error creating classroom', error: error.message });
  }
};

// @desc    Get classrooms for current user (teacher or student)
export const getMyClassrooms = async (req, res) => {
  try {
    const memberships = await ClassMembership.find({
      userId: req.user.id,
      status: 'approved',
    }).populate({
      path: 'classroomId',
      match: { isArchived: false },
      populate: [
        { path: 'courseId', select: 'name code' },
        { path: 'academicTermId', select: 'name year semester' },
        { path: 'createdBy', select: 'firstName lastName' },
      ],
    });

    const classrooms = memberships
      .filter((m) => m.classroomId)
      .map((m) => ({ ...m.classroomId.toObject(), memberRole: m.role }));

    res.status(200).json({ success: true, data: classrooms });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching classrooms' });
  }
};

// @desc    Get single classroom with details
export const getClassroom = async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id)
      .populate('courseId', 'name code')
      .populate('academicTermId', 'name year semester')
      .populate('curriculumId', 'name code regulationType')
      .populate('createdBy', 'firstName lastName email');

    if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found' });

    // Get member count
    const memberCount = await ClassMembership.countDocuments({
      classroomId: classroom._id,
      status: 'approved',
    });

    // Get subjects
    const subjects = await Subject.find({ classroomId: classroom._id, isActive: true });

    // Get user's membership
    const membership = await ClassMembership.findOne({
      classroomId: classroom._id,
      userId: req.user.id,
    });

    res.status(200).json({
      success: true,
      data: {
        ...classroom.toObject(),
        memberCount,
        subjects,
        userMembership: membership,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching classroom' });
  }
};

// @desc    Join a classroom by code
export const joinClassroom = async (req, res) => {
  try {
    const { code } = req.body;
    const classroom = await Classroom.findOne({ code, isArchived: false });
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found with this code' });
    }

    const existingMembership = await ClassMembership.findOne({
      classroomId: classroom._id,
      userId: req.user.id,
    });

    if (existingMembership) {
      if (existingMembership.status === 'approved') {
        return res.status(400).json({ success: false, message: 'Already a member of this classroom' });
      }
      if (existingMembership.status === 'pending') {
        return res.status(400).json({ success: false, message: 'Join request already pending' });
      }
    }

    const isTeacher = req.user.role === 'teacher';

    // One-course limit: student can only have 1 pending or approved membership
    if (req.user.role === 'student') {
      const existingActive = await ClassMembership.findOne({
        userId: req.user.id,
        role: 'student',
        status: { $in: ['pending', 'approved'] },
      });
      if (existingActive) {
        const statusMsg = existingActive.status === 'approved' ? 'already enrolled in a course' : 'already have a pending request for another course';
        return res.status(400).json({
          success: false,
          message: `You ${statusMsg}. You can only be in one course at a time.`,
        });
      }
    }

    // Check max students (only for students)
    if (!isTeacher && classroom.maxStudents) {
      const currentCount = await ClassMembership.countDocuments({
        classroomId: classroom._id,
        status: 'approved',
        role: 'student',
      });
      if (currentCount >= classroom.maxStudents) {
        return res.status(400).json({ success: false, message: 'Classroom is full' });
      }
    }

    const membership = await ClassMembership.create({
      classroomId: classroom._id,
      userId: req.user.id,
      role: isTeacher ? 'teacher' : 'student',
      status: 'pending',
      requestedBy: isTeacher ? 'teacher' : 'student',
      requestMessage: req.body.message || '',
    });

    res.status(201).json({
      success: true,
      message: `Join request sent — waiting for ${isTeacher ? 'sub-admin' : 'teacher'} approval`,
      data: membership,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already associated with this classroom' });
    }
    res.status(500).json({ success: false, message: 'Error joining classroom', error: error.message });
  }
};

// @desc    Leave a classroom
export const leaveClassroom = async (req, res) => {
  try {
    const result = await ClassMembership.findOneAndDelete({
      classroomId: req.params.id,
      userId: req.user.id,
      role: 'student', // teachers can't leave, must transfer ownership
    });
    if (!result) return res.status(404).json({ success: false, message: 'Membership not found' });
    res.status(200).json({ success: true, message: 'Left classroom successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error leaving classroom' });
  }
};

// @desc    Get classroom members
export const getClassroomMembers = async (req, res) => {
  try {
    const members = await ClassMembership.find({
      classroomId: req.params.id,
    }).populate('userId', 'firstName lastName email role rollNumber');

    res.status(200).json({ success: true, data: members });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching members' });
  }
};

// @desc    Approve/reject join request
export const updateMembership = async (req, res) => {
  try {
    const { status } = req.body; // 'approved' or 'rejected'
    const membership = await ClassMembership.findByIdAndUpdate(
      req.params.membershipId,
      {
        status,
        reviewedBy: req.user.id,
        joinedAt: status === 'approved' ? new Date() : undefined,
      },
      { new: true }
    );
    if (!membership) return res.status(404).json({ success: false, message: 'Membership not found' });
    res.status(200).json({ success: true, data: membership });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating membership' });
  }
};

// @desc    Update classroom
export const updateClassroom = async (req, res) => {
  try {
    const classroom = await Classroom.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found' });
    res.status(200).json({ success: true, data: classroom });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating classroom' });
  }
};

// @desc    Archive classroom
export const archiveClassroom = async (req, res) => {
  try {
    const classroom = await Classroom.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      { isArchived: true },
      { new: true }
    );
    if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found' });
    res.status(200).json({ success: true, message: 'Classroom archived' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error archiving classroom' });
  }
};
