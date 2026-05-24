import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import RoleRequest from '../models/RoleRequest.js';
import Classroom from '../models/Classroom.js';
import ClassMembership from '../models/ClassMembership.js';
import Subject from '../models/Subject.js';
import Course from '../models/Course.js';
import Department from '../models/Department.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register new user
// @route   POST /api/auth/signup
export const signup = async (req, res) => {
  try {
    const { firstName, lastName, email, password, role, rollNumber, phone } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const userData = { firstName, lastName, email, password };
    if (role === 'teacher') {
      userData.role = 'pending_teacher';
    } else {
      userData.role = 'student';
    }
    if (rollNumber) userData.rollNumber = rollNumber;
    if (phone) userData.phone = phone;

    const user = await User.create(userData);

    if (user) {
      // Auto-create a RoleRequest if signing up as teacher
      if (user.role === 'pending_teacher') {
        await RoleRequest.create({
          userId: user._id,
          requestedRole: 'teacher',
          justification: 'Signed up as teacher — awaiting admin approval',
        });
      }

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          token: generateToken(user._id),
        },
      });
    }

    return res.status(400).json({ success: false, message: 'Invalid user data' });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ success: false, message: 'Server error during signup' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

// @desc    Get current authenticated user
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').populate('departmentId', 'name code');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const allowed = ['firstName', 'lastName', 'phone', 'bio', 'rollNumber'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating profile' });
  }
};

// @desc    Change password
// @route   PUT /api/auth/password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Provide current and new password' });
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error changing password' });
  }
};

// @desc    Get all teachers (admin)
// @route   GET /api/auth/teachers
export const getTeachers = async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('firstName lastName email createdAt lastLogin')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: teachers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching teachers' });
  }
};

// @desc    Remove teacher (demote to student)
// @route   DELETE /api/auth/remove-teacher/:id
export const removeTeacher = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (targetUser.role !== 'teacher') {
      return res.status(400).json({ success: false, message: 'User is not a teacher' });
    }

    const name = `${targetUser.firstName} ${targetUser.lastName}`;

    // Delete all role requests for this user
    await RoleRequest.deleteMany({ userId: targetUser._id });

    // Delete the user account
    await User.findByIdAndDelete(targetUser._id);

    res.status(200).json({ success: true, message: `${name}'s account has been deleted.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error removing teacher' });
  }
};

// @desc    Admin creates a teacher account
// @route   POST /api/auth/create-teacher
export const createTeacher = async (req, res) => {
  try {
    const { firstName, lastName, email, password, departmentId, phone } = req.body;

    if (!firstName || !lastName || !email || !password || !departmentId) {
      return res.status(400).json({
        success: false,
        message: 'firstName, lastName, email, password, and departmentId are required',
      });
    }

    // Check if department exists
    const dept = await Department.findById(departmentId);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists' });
    }

    const teacher = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: 'teacher',
      departmentId,
      phone: phone || undefined,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: `Teacher ${firstName} ${lastName} created successfully`,
      data: {
        _id: teacher._id,
        firstName: teacher.firstName,
        lastName: teacher.lastName,
        email: teacher.email,
        role: teacher.role,
        departmentId: teacher.departmentId,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate email' });
    }
    res.status(500).json({ success: false, message: 'Error creating teacher', error: error.message });
  }
};

// @desc    Admin gets semester overview — all classrooms grouped by department
// @route   GET /api/auth/admin/semester-overview
export const getAdminSemesterOverview = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true });

    const overview = await Promise.all(
      departments.map(async (dept) => {
        const courses = await Course.find({ departmentId: dept._id, isActive: true });
        const courseIds = courses.map((c) => c._id);

        const classrooms = await Classroom.find({ courseId: { $in: courseIds }, isArchived: false })
          .populate('courseId', 'name code totalSemesters')
          .populate('academicTermId', 'name year semester')
          .populate('classTeacherId', 'firstName lastName email')
          .sort({ year: 1 });

        const classroomData = await Promise.all(
          classrooms.map(async (c) => {
            const studentCount = await ClassMembership.countDocuments({
              classroomId: c._id,
              role: 'student',
              status: 'approved',
            });
            const termSem = c.academicTermId?.semester || 1;
            const currentSemester = termSem === 1 ? (2 * c.year - 1) : (2 * c.year);
            return {
              ...c.toObject(),
              studentCount,
              currentSemester,
            };
          })
        );

        return {
          department: dept,
          courses,
          classrooms: classroomData,
        };
      })
    );

    res.status(200).json({ success: true, data: overview });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching semester overview', error: error.message });
  }
};
