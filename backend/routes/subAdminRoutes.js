import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  createSubject,
  addOpenElective,
  updateSubject,
  deleteSubject,
  assignTeacherToSubject,
  removeTeacherFromSubject,
  demoteStudent,
  getClassroomStudents,
  getDepartmentOverview,
  progressSemester,
  getArchivedSubjects,
  getMyDepartmentClassrooms,
  getClassroomSubjects,
  getDepartmentTeachers,
  updateStudentMembership,
  getDepartmentPendingRequests,
  createStudent,
  setClassTeacher,
  createYearOneClassroom,
} from '../controllers/subAdminController.js';

const router = express.Router();

const subAdminAuth = [protect, authorize('sub_admin', 'admin')];
const classTeacherAuth = [protect, authorize('sub_admin', 'admin', 'teacher')];

// Department overview
router.get('/department-overview', ...subAdminAuth, getDepartmentOverview);

// Classrooms
router.get('/classrooms', ...subAdminAuth, getMyDepartmentClassrooms);
router.get('/classroom/:classroomId/subjects', ...subAdminAuth, getClassroomSubjects);
router.get('/classroom/:classroomId/students', ...subAdminAuth, getClassroomStudents);
router.get('/classroom/:classroomId/archived-subjects', ...subAdminAuth, getArchivedSubjects);

// Subject management
router.post('/subjects', ...subAdminAuth, createSubject);
router.post('/subjects/open-elective', ...subAdminAuth, addOpenElective);
router.put('/subjects/:id', ...subAdminAuth, updateSubject);
router.delete('/subjects/:id', ...subAdminAuth, deleteSubject);

// Teacher assignment
router.post('/subjects/:id/assign-teacher', ...subAdminAuth, assignTeacherToSubject);
router.delete('/subjects/:subjectId/remove-teacher/:teacherId', ...subAdminAuth, removeTeacherFromSubject);
router.get('/teachers', ...subAdminAuth, getDepartmentTeachers);

// Student management
router.post('/students', ...subAdminAuth, createStudent);
router.put('/demote-student', ...classTeacherAuth, demoteStudent);
router.put('/membership/:membershipId', ...subAdminAuth, updateStudentMembership);
router.get('/pending-requests', ...subAdminAuth, getDepartmentPendingRequests);

// Class teacher
router.put('/classroom/:id/class-teacher', ...subAdminAuth, setClassTeacher);

// Semester progression
router.post('/progress-semester', ...subAdminAuth, progressSemester);
router.post('/create-year-one', ...subAdminAuth, createYearOneClassroom);

export default router;
