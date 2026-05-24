import Subject from '../models/Subject.js';
import SubjectTeacher from '../models/SubjectTeacher.js';
import SubjectEnrollment from '../models/SubjectEnrollment.js';
import ClassMembership from '../models/ClassMembership.js';
import Classroom from '../models/Classroom.js';
import Course from '../models/Course.js';
import Department from '../models/Department.js';
import AcademicTerm from '../models/AcademicTerm.js';
import User from '../models/User.js';

// ═══════════════════════════════════════════════════════
//  SUBJECT MANAGEMENT — only sub_admin / admin
// ═══════════════════════════════════════════════════════

// @desc    Sub-admin creates a subject in a classroom
// @route   POST /api/sub-admin/subjects
export const createSubject = async (req, res) => {
  try {
    const { name, code, classroomId, credits, description, semester, type } = req.body;

    // Verify the classroom exists
    const classroom = await Classroom.findById(classroomId).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // If sub_admin, verify they belong to the department of this classroom's course
    if (req.user.role === 'sub_admin') {
      const course = await Course.findById(classroom.courseId);
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only add subjects to classrooms in your department',
        });
      }
    }

    const subject = await Subject.create({
      name,
      code,
      classroomId,
      credits: credits || 3,
      description: description || `${name} for ${classroom.name}`,
      semester: semester || (classroom.year ? 2 * classroom.year - 1 : undefined),
      type: type || 'core',
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Subject with this code already exists' });
    }
    res.status(500).json({ success: false, message: 'Error creating subject', error: error.message });
  }
};

// @desc    Sub-admin adds an open elective from another department
// @route   POST /api/sub-admin/subjects/open-elective
export const addOpenElective = async (req, res) => {
  try {
    const { name, code, classroomId, credits, description, semester, originDepartmentCode } = req.body;

    const classroom = await Classroom.findById(classroomId).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Sub-admin must belong to the classroom's department
    if (req.user.role === 'sub_admin') {
      const course = await Course.findById(classroom.courseId);
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only add open electives to classrooms in your department',
        });
      }
    }

    // Find the origin department
    let originDept = null;
    if (originDepartmentCode) {
      originDept = await Department.findOne({ code: originDepartmentCode });
      if (!originDept) {
        return res.status(404).json({ success: false, message: 'Origin department not found' });
      }
    }

    const subject = await Subject.create({
      name,
      code,
      classroomId,
      credits: credits || 3,
      description: description || `Open Elective: ${name}`,
      semester: semester || (classroom.year ? 2 * classroom.year - 1 : undefined),
      type: 'open_elective',
      originDepartmentId: originDept?._id,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error adding open elective', error: error.message });
  }
};

// @desc    Sub-admin updates a subject
// @route   PUT /api/sub-admin/subjects/:id
export const updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id).populate({
      path: 'classroomId',
      populate: { path: 'courseId' },
    });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    // Verify department access for sub_admin
    if (req.user.role === 'sub_admin') {
      const course = subject.classroomId?.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    const allowed = ['name', 'code', 'credits', 'description', 'semester', 'type', 'syllabus'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await Subject.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating subject' });
  }
};

// @desc    Sub-admin deletes (deactivates) a subject
// @route   DELETE /api/sub-admin/subjects/:id
export const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id).populate({
      path: 'classroomId',
      populate: { path: 'courseId' },
    });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    if (req.user.role === 'sub_admin') {
      const course = subject.classroomId?.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    subject.isActive = false;
    await subject.save();
    res.status(200).json({ success: true, message: 'Subject deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting subject' });
  }
};

// @desc    Sub-admin assigns a teacher to a subject
// @route   POST /api/sub-admin/subjects/:id/assign-teacher
export const assignTeacherToSubject = async (req, res) => {
  try {
    const { teacherId, role } = req.body;

    const subject = await Subject.findById(req.params.id).populate({
      path: 'classroomId',
      populate: { path: 'courseId' },
    });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    // Verify the teacher exists and is actually a teacher
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(400).json({ success: false, message: 'Invalid teacher' });
    }

    const assignment = await SubjectTeacher.create({
      subjectId: subject._id,
      userId: teacherId,
      role: role || 'primary',
    });

    // Also ensure teacher is a member of the classroom
    const existingMembership = await ClassMembership.findOne({
      classroomId: subject.classroomId._id || subject.classroomId,
      userId: teacherId,
    });
    if (!existingMembership) {
      await ClassMembership.create({
        classroomId: subject.classroomId._id || subject.classroomId,
        userId: teacherId,
        role: 'teacher',
        status: 'approved',
        requestedBy: 'teacher',
        joinedAt: new Date(),
      });
    }

    res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Teacher already assigned to this subject' });
    }
    res.status(500).json({ success: false, message: 'Error assigning teacher', error: error.message });
  }
};

// @desc    Sub-admin removes a teacher from a subject
// @route   DELETE /api/sub-admin/subjects/:subjectId/remove-teacher/:teacherId
export const removeTeacherFromSubject = async (req, res) => {
  try {
    const result = await SubjectTeacher.findOneAndDelete({
      subjectId: req.params.subjectId,
      userId: req.params.teacherId,
    });
    if (!result) {
      return res.status(404).json({ success: false, message: 'Teacher assignment not found' });
    }
    res.status(200).json({ success: true, message: 'Teacher removed from subject' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error removing teacher' });
  }
};

// ═══════════════════════════════════════════════════════
//  STUDENT MANAGEMENT — demote / remove from course
// ═══════════════════════════════════════════════════════

// @desc    Sub-admin removes or moves a student to another year/classroom
// @route   PUT /api/sub-admin/demote-student
export const demoteStudent = async (req, res) => {
  try {
    const { studentId, classroomId, reason, targetClassroomId } = req.body;

    const classroom = await Classroom.findById(classroomId).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    // Verify department access (sub_admin or class teacher)
    if (req.user.role === 'sub_admin') {
      const course = classroom.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    } else if (req.user.role === 'teacher') {
      // Class teacher can also manage students
      if (classroom.classTeacherId?.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Only the class teacher can manage students' });
      }
    }

    // Update the membership status to 'removed'
    const membership = await ClassMembership.findOneAndUpdate(
      { classroomId, userId: studentId, role: 'student' },
      {
        status: 'removed',
        reviewedBy: req.user.id,
        requestMessage: reason || 'Removed by sub-admin',
      },
      { new: true }
    );

    if (!membership) {
      return res.status(404).json({ success: false, message: 'Student membership not found' });
    }

    // Also remove from all subjects in this classroom
    const subjects = await Subject.find({ classroomId });
    const subjectIds = subjects.map((s) => s._id);

    await SubjectEnrollment.updateMany(
      { subjectId: { $in: subjectIds }, userId: studentId },
      { status: 'removed', reviewedBy: req.user.id }
    );

    // If targetClassroomId is provided, move the student to that classroom
    if (targetClassroomId) {
      const targetClassroom = await Classroom.findById(targetClassroomId).populate('courseId');
      if (!targetClassroom) {
        return res.status(404).json({ success: false, message: 'Target classroom not found' });
      }

      // Check if student already has a membership in the target classroom
      const existingTarget = await ClassMembership.findOne({
        classroomId: targetClassroomId,
        userId: studentId,
      });

      if (existingTarget) {
        // Reactivate existing membership
        existingTarget.status = 'approved';
        existingTarget.reviewedBy = req.user.id;
        existingTarget.joinedAt = new Date();
        existingTarget.requestMessage = `Moved from ${classroom.name}: ${reason || 'Demoted by sub-admin'}`;
        await existingTarget.save();
      } else {
        await ClassMembership.create({
          classroomId: targetClassroomId,
          userId: studentId,
          role: 'student',
          status: 'approved',
          requestedBy: 'admin',
          joinedAt: new Date(),
          reviewedBy: req.user.id,
          requestMessage: `Moved from ${classroom.name}: ${reason || 'Demoted by sub-admin'}`,
        });
      }

      return res.status(200).json({
        success: true,
        message: `Student moved from ${classroom.name} to ${targetClassroom.name}`,
        data: { from: classroom.name, to: targetClassroom.name },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Student removed from classroom and all its subjects.',
      data: membership,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error demoting student', error: error.message });
  }
};

// @desc    Get students in a classroom (for sub-admin management)
// @route   GET /api/sub-admin/classroom/:classroomId/students
export const getClassroomStudents = async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.classroomId).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    if (req.user.role === 'sub_admin') {
      const course = classroom.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    const members = await ClassMembership.find({
      classroomId: req.params.classroomId,
      role: 'student',
    })
      .populate('userId', 'firstName lastName email rollNumber')
      .sort({ status: 1 });

    res.status(200).json({ success: true, data: members });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching students' });
  }
};

// ═══════════════════════════════════════════════════════
//  SEMESTER PROGRESSION — archive old, create new
// ═══════════════════════════════════════════════════════

// @desc    Get department overview for sub-admin (courses, classrooms, subjects)
// @route   GET /api/sub-admin/department-overview
export const getDepartmentOverview = async (req, res) => {
  try {
    const deptId = req.user.departmentId;
    if (!deptId) {
      return res.status(400).json({ success: false, message: 'No department assigned to your account' });
    }

    const department = await Department.findById(deptId);
    const courses = await Course.find({ departmentId: deptId, isActive: true });
    const courseIds = courses.map((c) => c._id);

    // Get all classrooms for these courses
    const classrooms = await Classroom.find({ courseId: { $in: courseIds } })
      .populate('courseId', 'name code totalSemesters')
      .populate('academicTermId', 'name year semester')
      .populate('classTeacherId', 'firstName lastName email')
      .sort({ year: 1, isArchived: 1 });

    // For each classroom, get stats
    const classroomData = await Promise.all(
      classrooms.map(async (c) => {
        const studentCount = await ClassMembership.countDocuments({
          classroomId: c._id,
          role: 'student',
          status: 'approved',
        });
        const subjectCount = await Subject.countDocuments({
          classroomId: c._id,
          isActive: true,
        });
        const archivedSubjectCount = await Subject.countDocuments({
          classroomId: c._id,
          isArchived: true,
        });
        return {
          ...c.toObject(),
          studentCount,
          subjectCount,
          archivedSubjectCount,
        };
      })
    );

    // Get teachers in the department
    const teachers = await User.find({ departmentId: deptId, role: 'teacher' })
      .select('firstName lastName email');

    res.status(200).json({
      success: true,
      data: {
        department,
        courses,
        classrooms: classroomData,
        teachers,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching overview', error: error.message });
  }
};

// @desc    Progress ALL classrooms in the department to next semester at once
// @route   POST /api/sub-admin/progress-semester
export const progressSemester = async (req, res) => {
  try {
    const deptId = req.user.departmentId;
    if (!deptId) {
      return res.status(400).json({ success: false, message: 'No department assigned to your account' });
    }

    // Get all courses in the department
    const courses = await Course.find({ departmentId: deptId, isActive: true });
    if (!courses.length) {
      return res.status(400).json({ success: false, message: 'No courses found in your department' });
    }
    const courseIds = courses.map((c) => c._id);

    // Get all active (non-archived) classrooms, sorted by year ascending
    // so Y1-Y3 are updated before Y4 graduates (avoids code conflicts)
    const allClassrooms = await Classroom.find({
      courseId: { $in: courseIds },
      isArchived: false,
    })
      .populate('courseId')
      .populate('academicTermId')
      .sort({ year: 1 });

    if (!allClassrooms.length) {
      return res.status(400).json({ success: false, message: 'No active classrooms to progress' });
    }

    const results = [];
    const graduated = [];
    const termCache = {}; // cache next terms to avoid duplicates

    // Helper: get or create the next academic term for a given current term
    const getNextTerm = async (currentTerm) => {
      const nextSem = currentTerm.semester === 1 ? 2 : 1;
      const nextYr = nextSem === 1 ? currentTerm.year + 1 : currentTerm.year;
      const key = `${nextYr}-${nextSem}`;

      if (termCache[key]) return termCache[key];

      let nt = await AcademicTerm.findOne({ year: nextYr, semester: nextSem });
      if (!nt) {
        const startMonth = nextSem === 1 ? '07' : '01';
        const endMonth = nextSem === 1 ? '12' : '06';
        const label = nextSem === 1 ? 'Odd' : 'Even';
        nt = await AcademicTerm.create({
          name: `${nextYr}-${String(nextYr + 1).slice(2)} ${label} Semester`,
          year: nextYr,
          semester: nextSem,
          startDate: new Date(`${nextYr}-${startMonth}-01`),
          endDate: new Date(`${nextYr}-${endMonth}-${nextSem === 1 ? '15' : '30'}`),
          isCurrent: false,
        });
      }
      termCache[key] = nt;
      return nt;
    };

    // ── Phase 1: progress non-graduating classrooms (Y1, Y2, Y3, etc.) ──
    for (const classroom of allClassrooms) {
      const course = classroom.courseId;
      const termSemester = classroom.academicTermId?.semester || 1;
      const currentSemester = termSemester === 1 ? (2 * classroom.year - 1) : (2 * classroom.year);
      const maxSemesters = course.totalSemesters || 8;

      if (currentSemester >= maxSemesters) continue; // handle in Phase 2

      const nextTerm = await getNextTerm(classroom.academicTermId);
      const nextSemester = currentSemester + 1;
      const isYearAdvance = termSemester === 2;
      const newYear = isYearAdvance ? classroom.year + 1 : classroom.year;
      const semLabel = nextTerm.semester === 1 ? 'ODD' : 'EVEN';
      const newCode = `${course.code.replace('BT', '')}-Y${newYear}-${nextTerm.year}-${semLabel}`;

      // Archive current subjects
      await Subject.updateMany(
        { classroomId: classroom._id, isArchived: false, isActive: true },
        { isArchived: true, archivedAt: new Date() }
      );

      classroom.academicTermId = nextTerm._id;
      classroom.code = newCode;
      classroom.year = newYear;
      classroom.description = `Year ${newYear} classroom for ${course.name} (Semester ${nextSemester})`;
      await classroom.save();

      results.push({
        classroomName: classroom.name,
        from: currentSemester,
        to: nextSemester,
        year: newYear,
        yearAdvanced: isYearAdvance,
      });
    }

    // ── Phase 2: graduate final-year classrooms ──
    for (const classroom of allClassrooms) {
      const course = classroom.courseId;
      const termSemester = classroom.academicTermId?.semester || 1;
      const currentSemester = termSemester === 1 ? (2 * classroom.year - 1) : (2 * classroom.year);
      const maxSemesters = course.totalSemesters || 8;

      if (currentSemester < maxSemesters) continue; // already handled

      const nextTerm = await getNextTerm(classroom.academicTermId);

      // Archive subjects
      await Subject.updateMany(
        { classroomId: classroom._id, isArchived: false, isActive: true },
        { isArchived: true, archivedAt: new Date() }
      );

      // Archive classroom + graduate students
      classroom.isArchived = true;
      classroom.description = `Graduated — ${classroom.name} (completed ${maxSemesters} semesters)`;
      await classroom.save();

      await ClassMembership.updateMany(
        { classroomId: classroom._id, role: 'student', status: 'approved' },
        { status: 'removed', requestMessage: 'Graduated — course completed' }
      );

      graduated.push({
        classroomName: classroom.name,
        courseName: course.name,
        courseId: course._id,
        courseCode: course.code,
        year: classroom.year,
      });

      // NOTE: Y1 classrooms are NOT auto-created here.
      // The sub-admin creates them manually via createYearOneClassroom endpoint.
    }

    const nextTermName = Object.values(termCache)[0]?.name || '';

    res.status(200).json({
      success: true,
      message: `All classrooms progressed. ${graduated.length} batch(es) graduated.`,
      data: {
        progressed: results,
        graduated,
        nextTerm: nextTermName,
        note: 'All previous subjects are archived. Graduated students are removed. Use "Create Year 1" to create new classrooms for incoming batches.',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error progressing semester', error: error.message });
  }
};

// @desc    Create a Year 1 classroom for a course (after graduation)
// @route   POST /api/sub-admin/create-year-one
export const createYearOneClassroom = async (req, res) => {
  try {
    const { courseId } = req.body;
    const deptId = req.user.departmentId;

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'courseId is required' });
    }

    const course = await Course.findById(courseId);
    if (!course || course.departmentId.toString() !== deptId?.toString()) {
      return res.status(403).json({ success: false, message: 'Course not found or not in your department' });
    }

    // Check if a non-archived Y1 already exists
    const existing = await Classroom.findOne({ courseId: course._id, year: 1, isArchived: false });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A Year 1 classroom already exists for this course' });
    }

    // Determine the next academic term based on the most recent term
    const latestTerm = await AcademicTerm.findOne().sort({ year: -1, semester: -1 });
    let nextTerm = latestTerm;
    if (!nextTerm) {
      return res.status(400).json({ success: false, message: 'No academic terms found. Please create one first.' });
    }

    const semLabel = nextTerm.semester === 1 ? 'ODD' : 'EVEN';
    const newCode = `${course.code.replace('BT', '')}-Y1-${nextTerm.year}-${semLabel}`;

    const created = await Classroom.create({
      name: `${course.name} — Year 1`,
      code: newCode,
      description: `Year 1 classroom for ${course.name} (Semester 1)`,
      courseId: course._id,
      year: 1,
      section: 'A',
      academicTermId: nextTerm._id,
      createdBy: req.user.id,
      visibility: 'public',
      maxStudents: 60,
    });

    res.status(201).json({
      success: true,
      message: `Year 1 classroom created for ${course.name}`,
      data: {
        classroom: created,
        code: newCode,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'A classroom with this code already exists' });
    }
    res.status(500).json({ success: false, message: 'Error creating Year 1 classroom', error: error.message });
  }
};

// @desc    Sub-admin creates a student account and enrolls them in a classroom
// @route   POST /api/sub-admin/students
export const createStudent = async (req, res) => {
  try {
    const { firstName, lastName, email, password, rollNumber, phone, classroomId } = req.body;

    if (!firstName || !lastName || !email || !password || !classroomId) {
      return res.status(400).json({
        success: false,
        message: 'firstName, lastName, email, password, and classroomId are required',
      });
    }

    // Verify classroom exists & belongs to sub-admin's department
    const classroom = await Classroom.findById(classroomId).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    if (req.user.role === 'sub_admin') {
      const course = classroom.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    // Check if email already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists' });
    }

    // Create the student user
    const student = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: 'student',
      departmentId: classroom.courseId.departmentId,
      rollNumber: rollNumber || undefined,
      phone: phone || undefined,
      isActive: true,
    });

    // Enroll student in the classroom directly (approved)
    await ClassMembership.create({
      classroomId: classroom._id,
      userId: student._id,
      role: 'student',
      status: 'approved',
      requestedBy: 'admin',
      joinedAt: new Date(),
      reviewedBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: `Student ${firstName} ${lastName} created and enrolled in ${classroom.name}`,
      data: {
        student: { _id: student._id, firstName, lastName, email, role: 'student', rollNumber },
        classroom: { _id: classroom._id, name: classroom.name },
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate email or roll number' });
    }
    res.status(500).json({ success: false, message: 'Error creating student', error: error.message });
  }
};

// @desc    Sub-admin sets the class teacher for a classroom
// @route   PUT /api/sub-admin/classroom/:id/class-teacher
export const setClassTeacher = async (req, res) => {
  try {
    const { teacherId } = req.body;
    const classroom = await Classroom.findById(req.params.id).populate('courseId');
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    if (req.user.role === 'sub_admin') {
      const course = classroom.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    // Verify teacher exists
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(400).json({ success: false, message: 'Invalid teacher' });
    }

    classroom.classTeacherId = teacherId;
    await classroom.save();

    res.status(200).json({
      success: true,
      message: `${teacher.firstName} ${teacher.lastName} set as class teacher for ${classroom.name}`,
      data: classroom,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error setting class teacher', error: error.message });
  }
};

// @desc    Get archived subjects for a classroom (revisit)
// @route   GET /api/sub-admin/classroom/:classroomId/archived-subjects
export const getArchivedSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({
      classroomId: req.params.classroomId,
      isArchived: true,
    }).sort({ archivedAt: -1 });

    // Attach teachers
    const result = await Promise.all(
      subjects.map(async (s) => {
        const teachers = await SubjectTeacher.find({ subjectId: s._id })
          .populate('userId', 'firstName lastName email');
        return { ...s.toObject(), teachers };
      })
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching archived subjects' });
  }
};

// @desc    Get all classrooms in sub-admin's department
// @route   GET /api/sub-admin/classrooms
export const getMyDepartmentClassrooms = async (req, res) => {
  try {
    const deptId = req.user.departmentId;
    const courses = await Course.find({ departmentId: deptId });
    const courseIds = courses.map((c) => c._id);

    const classrooms = await Classroom.find({ courseId: { $in: courseIds } })
      .populate('courseId', 'name code duration totalSemesters')
      .populate('academicTermId', 'name year semester')
      .populate('classTeacherId', 'firstName lastName email')
      .sort({ year: 1 });

    res.status(200).json({ success: true, data: classrooms });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching classrooms' });
  }
};

// @desc    Get subjects for a specific classroom (for sub-admin — includes archived)
// @route   GET /api/sub-admin/classroom/:classroomId/subjects
export const getClassroomSubjects = async (req, res) => {
  try {
    const activeSubjects = await Subject.find({
      classroomId: req.params.classroomId,
      isActive: true,
      isArchived: false,
    });

    const archivedSubjects = await Subject.find({
      classroomId: req.params.classroomId,
      isArchived: true,
    });

    // Attach teachers to each
    const attachTeachers = async (subjects) =>
      Promise.all(
        subjects.map(async (s) => {
          const teachers = await SubjectTeacher.find({ subjectId: s._id })
            .populate('userId', 'firstName lastName email');
          return { ...s.toObject(), teachers };
        })
      );

    res.status(200).json({
      success: true,
      data: {
        active: await attachTeachers(activeSubjects),
        archived: await attachTeachers(archivedSubjects),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching subjects' });
  }
};

// @desc    Get all teachers in the department (for assigning to subjects)
// @route   GET /api/sub-admin/teachers
export const getDepartmentTeachers = async (req, res) => {
  try {
    const teachers = await User.find({
      departmentId: req.user.departmentId,
      role: 'teacher',
      isActive: true,
    }).select('firstName lastName email');

    res.status(200).json({ success: true, data: teachers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching teachers' });
  }
};

// @desc    Approve/reject pending student requests in sub-admin's department
// @route   PUT /api/sub-admin/membership/:membershipId
export const updateStudentMembership = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    const membership = await ClassMembership.findById(req.params.membershipId)
      .populate({
        path: 'classroomId',
        populate: { path: 'courseId' },
      });

    if (!membership) {
      return res.status(404).json({ success: false, message: 'Membership not found' });
    }

    // Verify department
    if (req.user.role === 'sub_admin') {
      const course = membership.classroomId?.courseId;
      if (!course || course.departmentId.toString() !== req.user.departmentId?.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized for this department' });
      }
    }

    membership.status = status;
    membership.reviewedBy = req.user.id;
    if (status === 'approved') membership.joinedAt = new Date();
    await membership.save();

    res.status(200).json({ success: true, data: membership });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating membership' });
  }
};

// @desc    Get pending requests in sub-admin's department
// @route   GET /api/sub-admin/pending-requests
export const getDepartmentPendingRequests = async (req, res) => {
  try {
    const deptId = req.user.departmentId;
    const courses = await Course.find({ departmentId: deptId });
    const courseIds = courses.map((c) => c._id);

    const classrooms = await Classroom.find({ courseId: { $in: courseIds } });
    const classroomIds = classrooms.map((c) => c._id);

    const pending = await ClassMembership.find({
      classroomId: { $in: classroomIds },
      status: 'pending',
    })
      .populate('userId', 'firstName lastName email rollNumber role')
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
