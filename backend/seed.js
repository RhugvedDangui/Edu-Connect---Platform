import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Models
import User from './models/User.js';
import Department from './models/Department.js';
import Course from './models/Course.js';
import AcademicTerm from './models/AcademicTerm.js';
import Classroom from './models/Classroom.js';
import ClassMembership from './models/ClassMembership.js';
import Subject from './models/Subject.js';
import SubjectTeacher from './models/SubjectTeacher.js';
import CourseSubject from './models/CourseSubject.js';
import CourseEnrollment from './models/CourseEnrollment.js';
import SubjectEnrollment from './models/SubjectEnrollment.js';
import Curriculum from './models/Curriculum.js';
import Lecture from './models/Lecture.js';
import LectureProcessing from './models/LectureProcessing.js';
import LectureProgress from './models/LectureProgress.js';
import LectureTopic from './models/LectureTopic.js';
import Assignment from './models/Assignment.js';
import AssignmentSubmission from './models/AssignmentSubmission.js';
import Quiz from './models/Quiz.js';
import QuizQuestion from './models/QuizQuestion.js';
import QuizAttempt from './models/QuizAttempt.js';
import Announcement from './models/Announcement.js';
import Doubt from './models/Doubt.js';
import DoubtReply from './models/DoubtReply.js';
import DoubtVote from './models/DoubtVote.js';
import Notification from './models/Notification.js';
import RoleRequest from './models/RoleRequest.js';
import StudentProgress from './models/StudentProgress.js';
import TopicMastery from './models/TopicMastery.js';
import ActivityLog from './models/ActivityLog.js';

dotenv.config();

// ═══════════════════════════════════════════════════════
//  SEED DATA
//  Hierarchy: Department → Course (degree) → Classroom (year) → Subjects
//
//  • 1 Admin, 4 Sub-Admins, 10 Teachers, 20 Students
//  • 4 Departments  (CSE, ECE, ME, CE)
//  • 4 Courses      (one B.Tech degree per dept, 4 yrs / 8 sems)
//  • 16 Classrooms  (one per course × year)
//  • 60 Subjects    (15 per course, spread across 4 years)
//  • +4 Open Electives (1 cross-dept per dept for Year 3)
//  • Teachers assigned to subjects via SubjectTeacher
//  • Semester scenario: Y4 was on Sem7 (odd) → progressed to Sem8 (even)
//    - Sem7 subjects archived, Sem8 subjects are active
//  • NO student enrollments — they join later
// ═══════════════════════════════════════════════════════

const ADMIN = {
  firstName: 'Fayaz', lastName: 'Khan',
  email: 'admin@educonnect.com', password: 'Admin@123', role: 'admin',
};

// ── Teachers: 3 per CSE/ECE, 2 per ME/CE ──
const TEACHERS = [
  // CSE (0-2)
  { firstName: 'Rajesh',  lastName: 'Sharma',  email: 'rajesh.sharma@educonnect.com',  deptCode: 'CSE' },
  { firstName: 'Priya',   lastName: 'Patel',   email: 'priya.patel@educonnect.com',    deptCode: 'CSE' },
  { firstName: 'Amit',    lastName: 'Verma',   email: 'amit.verma@educonnect.com',     deptCode: 'CSE' },
  // ECE (3-5)
  { firstName: 'Sneha',   lastName: 'Iyer',    email: 'sneha.iyer@educonnect.com',     deptCode: 'ECE' },
  { firstName: 'Vikram',  lastName: 'Singh',   email: 'vikram.singh@educonnect.com',   deptCode: 'ECE' },
  { firstName: 'Deepika', lastName: 'Rao',     email: 'deepika.rao@educonnect.com',    deptCode: 'ECE' },
  // ME (6-7)
  { firstName: 'Suresh',  lastName: 'Kumar',   email: 'suresh.kumar@educonnect.com',   deptCode: 'ME' },
  { firstName: 'Kavita',  lastName: 'Joshi',   email: 'kavita.joshi@educonnect.com',   deptCode: 'ME' },
  // CE (8-9)
  { firstName: 'Manish',  lastName: 'Tiwari',  email: 'manish.tiwari@educonnect.com',  deptCode: 'CE' },
  { firstName: 'Lakshmi', lastName: 'Nair',    email: 'lakshmi.nair@educonnect.com',   deptCode: 'CE' },
];

// ── Sub-Admins: 1 per department ──
const SUB_ADMINS = [
  { firstName: 'Arun',    lastName: 'Gupta',    email: 'arun.gupta@educonnect.com',    deptCode: 'CSE' },
  { firstName: 'Rekha',   lastName: 'Menon',    email: 'rekha.menon@educonnect.com',   deptCode: 'ECE' },
  { firstName: 'Dinesh',  lastName: 'Pandey',   email: 'dinesh.pandey@educonnect.com', deptCode: 'ME' },
  { firstName: 'Sunita',  lastName: 'Rathore',  email: 'sunita.rathore@educonnect.com', deptCode: 'CE' },
];

// 20 students — 5 per department, spread across 4 years
// NO enrollments in seed — they join courses/subjects later
const STUDENTS = [
  // CSE
  { firstName: 'Arjun',     lastName: 'Nair',     email: 'arjun.nair@educonnect.com',         deptCode: 'CSE', year: 1 },
  { firstName: 'Meera',     lastName: 'Reddy',    email: 'meera.reddy@educonnect.com',        deptCode: 'CSE', year: 1 },
  { firstName: 'Rohan',     lastName: 'Kumar',    email: 'rohan.kumar@educonnect.com',        deptCode: 'CSE', year: 2 },
  { firstName: 'Ananya',    lastName: 'Das',      email: 'ananya.das@educonnect.com',         deptCode: 'CSE', year: 3 },
  { firstName: 'Karthik',   lastName: 'Menon',    email: 'karthik.menon@educonnect.com',      deptCode: 'CSE', year: 4 },
  // ECE
  { firstName: 'Siddharth', lastName: 'Pillai',   email: 'siddharth.pillai@educonnect.com',   deptCode: 'ECE', year: 1 },
  { firstName: 'Divya',     lastName: 'Krishnan', email: 'divya.krishnan@educonnect.com',     deptCode: 'ECE', year: 2 },
  { firstName: 'Harsh',     lastName: 'Agarwal',  email: 'harsh.agarwal@educonnect.com',      deptCode: 'ECE', year: 2 },
  { firstName: 'Neha',      lastName: 'Saxena',   email: 'neha.saxena@educonnect.com',        deptCode: 'ECE', year: 3 },
  { firstName: 'Ravi',      lastName: 'Chandran', email: 'ravi.chandran@educonnect.com',      deptCode: 'ECE', year: 4 },
  // ME
  { firstName: 'Aditya',    lastName: 'Jain',     email: 'aditya.jain@educonnect.com',        deptCode: 'ME',  year: 1 },
  { firstName: 'Pooja',     lastName: 'Mishra',   email: 'pooja.mishra@educonnect.com',       deptCode: 'ME',  year: 2 },
  { firstName: 'Varun',     lastName: 'Bhat',     email: 'varun.bhat@educonnect.com',         deptCode: 'ME',  year: 3 },
  { firstName: 'Shreya',    lastName: 'Kulkarni', email: 'shreya.kulkarni@educonnect.com',    deptCode: 'ME',  year: 3 },
  { firstName: 'Nikhil',    lastName: 'Yadav',    email: 'nikhil.yadav@educonnect.com',       deptCode: 'ME',  year: 4 },
  // CE
  { firstName: 'Ishita',    lastName: 'Sinha',    email: 'ishita.sinha@educonnect.com',       deptCode: 'CE',  year: 1 },
  { firstName: 'Pranav',    lastName: 'Desai',    email: 'pranav.desai@educonnect.com',       deptCode: 'CE',  year: 2 },
  { firstName: 'Tanvi',     lastName: 'Chopra',   email: 'tanvi.chopra@educonnect.com',       deptCode: 'CE',  year: 3 },
  { firstName: 'Sahil',     lastName: 'Kapoor',   email: 'sahil.kapoor@educonnect.com',       deptCode: 'CE',  year: 4 },
  { firstName: 'Ritika',    lastName: 'Bansal',   email: 'ritika.bansal@educonnect.com',      deptCode: 'CE',  year: 4 },
];

const DEPARTMENTS = [
  { name: 'Computer Science & Engineering', code: 'CSE', description: 'Department of Computer Science and Engineering' },
  { name: 'Electronics & Communication',    code: 'ECE', description: 'Department of Electronics and Communication Engineering' },
  { name: 'Mechanical Engineering',         code: 'ME',  description: 'Department of Mechanical Engineering' },
  { name: 'Civil Engineering',              code: 'CE',  description: 'Department of Civil Engineering' },
];

// 4 degree-program courses — one per department
const COURSES = [
  { name: 'B.Tech Computer Science & Engineering',  code: 'BTCSE', deptCode: 'CSE', duration: 4, totalSemesters: 8, description: 'Bachelor of Technology in Computer Science & Engineering' },
  { name: 'B.Tech Electronics & Communication',     code: 'BTECE', deptCode: 'ECE', duration: 4, totalSemesters: 8, description: 'Bachelor of Technology in Electronics & Communication Engineering' },
  { name: 'B.Tech Mechanical Engineering',           code: 'BTME',  deptCode: 'ME',  duration: 4, totalSemesters: 8, description: 'Bachelor of Technology in Mechanical Engineering' },
  { name: 'B.Tech Civil Engineering',                code: 'BTCE',  deptCode: 'CE',  duration: 4, totalSemesters: 8, description: 'Bachelor of Technology in Civil Engineering' },
];

// 60 subjects — 15 per course (4 per year for Y1-Y3, 3 for Y4)
// teacherIdx = global index into TEACHERS[]
const SUBJECTS_DATA = [
  // ─── CSE  (teachers: 0=Rajesh, 1=Priya, 2=Amit) ───
  // Year 1
  { name: 'Engineering Mathematics I',     code: 'CS101', deptCode: 'CSE', year: 1, credits: 4, teacherIdx: 0 },
  { name: 'Programming in C',              code: 'CS102', deptCode: 'CSE', year: 1, credits: 4, teacherIdx: 0 },
  { name: 'Digital Logic Design',          code: 'CS103', deptCode: 'CSE', year: 1, credits: 3, teacherIdx: 1 },
  { name: 'Software Engineering ',          code: 'CS104', deptCode: 'CSE', year: 1, credits: 2, teacherIdx: 0 },
  // Year 2
  { name: 'Data Structures & Algorithms',  code: 'CS201', deptCode: 'CSE', year: 2, credits: 4, teacherIdx: 0 },
  { name: 'Object Oriented Programming',   code: 'CS202', deptCode: 'CSE', year: 2, credits: 4, teacherIdx: 1 },
  { name: 'Database Management Systems',   code: 'CS203', deptCode: 'CSE', year: 2, credits: 4, teacherIdx: 2 },
  { name: 'Discrete Mathematics',          code: 'CS204', deptCode: 'CSE', year: 2, credits: 3, teacherIdx: 2 },
  // Year 3
  { name: 'Computer Networks',             code: 'CS301', deptCode: 'CSE', year: 3, credits: 4, teacherIdx: 0 },
  { name: 'Operating Systems',             code: 'CS302', deptCode: 'CSE', year: 3, credits: 4, teacherIdx: 1 },
  { name: 'Software Engineering',          code: 'CS303', deptCode: 'CSE', year: 3, credits: 3, teacherIdx: 2 },
  { name: 'Theory of Computation',         code: 'CS304', deptCode: 'CSE', year: 3, credits: 3, teacherIdx: 2 },
  // Year 4
  { name: 'Artificial Intelligence',       code: 'CS401', deptCode: 'CSE', year: 4, credits: 4, teacherIdx: 0 },
  { name: 'Machine Learning',              code: 'CS402', deptCode: 'CSE', year: 4, credits: 4, teacherIdx: 1 },
  { name: 'Cloud Computing',              code: 'CS403', deptCode: 'CSE', year: 4, credits: 3, teacherIdx: 2 },

  // ─── ECE  (teachers: 3=Sneha, 4=Vikram, 5=Deepika) ───
  // Year 1
  { name: 'Basic Electronics',             code: 'EC101', deptCode: 'ECE', year: 1, credits: 4, teacherIdx: 3 },
  { name: 'Circuit Theory',               code: 'EC102', deptCode: 'ECE', year: 1, credits: 4, teacherIdx: 3 },
  { name: 'Engineering Mathematics II',    code: 'EC103', deptCode: 'ECE', year: 1, credits: 4, teacherIdx: 4 },
  { name: 'Electronic Devices',           code: 'EC104', deptCode: 'ECE', year: 1, credits: 3, teacherIdx: 4 },
  // Year 2
  { name: 'Digital Electronics',           code: 'EC201', deptCode: 'ECE', year: 2, credits: 4, teacherIdx: 3 },
  { name: 'Signals & Systems',            code: 'EC202', deptCode: 'ECE', year: 2, credits: 4, teacherIdx: 4 },
  { name: 'Analog Communication',         code: 'EC203', deptCode: 'ECE', year: 2, credits: 3, teacherIdx: 5 },
  { name: 'Network Analysis',             code: 'EC204', deptCode: 'ECE', year: 2, credits: 3, teacherIdx: 5 },
  // Year 3
  { name: 'Embedded Systems',             code: 'EC301', deptCode: 'ECE', year: 3, credits: 4, teacherIdx: 3 },
  { name: 'Digital Communication',        code: 'EC302', deptCode: 'ECE', year: 3, credits: 4, teacherIdx: 4 },
  { name: 'Microprocessors',              code: 'EC303', deptCode: 'ECE', year: 3, credits: 3, teacherIdx: 5 },
  { name: 'Control Systems',              code: 'EC304', deptCode: 'ECE', year: 3, credits: 3, teacherIdx: 5 },
  { name: 'Software Engineering',         code: 'EC305', deptCode: 'ECE', year: 3, credits: 3, teacherIdx: 4 },
  // Year 4
  { name: 'VLSI Design',                  code: 'EC401', deptCode: 'ECE', year: 4, credits: 4, teacherIdx: 3 },
  { name: 'Wireless Communication',       code: 'EC402', deptCode: 'ECE', year: 4, credits: 3, teacherIdx: 4 },
  { name: 'Optical Communication',        code: 'EC403', deptCode: 'ECE', year: 4, credits: 3, teacherIdx: 5 },

  // ─── ME  (teachers: 6=Suresh, 7=Kavita) ───
  // Year 1
  { name: 'Engineering Mechanics',         code: 'ME101', deptCode: 'ME', year: 1, credits: 4, teacherIdx: 6 },
  { name: 'Engineering Drawing',           code: 'ME102', deptCode: 'ME', year: 1, credits: 3, teacherIdx: 6 },
  { name: 'Workshop Practice',            code: 'ME103', deptCode: 'ME', year: 1, credits: 2, teacherIdx: 7 },
  { name: 'Material Science',             code: 'ME104', deptCode: 'ME', year: 1, credits: 3, teacherIdx: 7 },
  // Year 2
  { name: 'Thermodynamics',               code: 'ME201', deptCode: 'ME', year: 2, credits: 4, teacherIdx: 6 },
  { name: 'Strength of Materials',        code: 'ME202', deptCode: 'ME', year: 2, credits: 4, teacherIdx: 6 },
  { name: 'Fluid Mechanics',              code: 'ME203', deptCode: 'ME', year: 2, credits: 4, teacherIdx: 7 },
  { name: 'Kinematics of Machines',       code: 'ME204', deptCode: 'ME', year: 2, credits: 3, teacherIdx: 7 },
  // Year 3
  { name: 'Machine Design',               code: 'ME301', deptCode: 'ME', year: 3, credits: 4, teacherIdx: 6 },
  { name: 'Heat Transfer',                code: 'ME302', deptCode: 'ME', year: 3, credits: 4, teacherIdx: 6 },
  { name: 'Manufacturing Processes',       code: 'ME303', deptCode: 'ME', year: 3, credits: 3, teacherIdx: 7 },
  { name: 'Dynamics of Machinery',        code: 'ME304', deptCode: 'ME', year: 3, credits: 3, teacherIdx: 7 },
  // Year 4
  { name: 'Automobile Engineering',        code: 'ME401', deptCode: 'ME', year: 4, credits: 3, teacherIdx: 6 },
  { name: 'Power Plant Engineering',      code: 'ME402', deptCode: 'ME', year: 4, credits: 3, teacherIdx: 7 },
  { name: 'CAD/CAM',                      code: 'ME403', deptCode: 'ME', year: 4, credits: 3, teacherIdx: 7 },

  // ─── CE  (teachers: 8=Manish, 9=Lakshmi) ───
  // Year 1
  { name: 'Surveying',                    code: 'CE101', deptCode: 'CE', year: 1, credits: 4, teacherIdx: 8 },
  { name: 'Building Materials',           code: 'CE102', deptCode: 'CE', year: 1, credits: 3, teacherIdx: 8 },
  { name: 'Engineering Geology',          code: 'CE103', deptCode: 'CE', year: 1, credits: 3, teacherIdx: 9 },
  { name: 'Mechanics of Solids',          code: 'CE104', deptCode: 'CE', year: 1, credits: 4, teacherIdx: 9 },
  // Year 2
  { name: 'Structural Analysis',          code: 'CE201', deptCode: 'CE', year: 2, credits: 4, teacherIdx: 8 },
  { name: 'Concrete Technology',          code: 'CE202', deptCode: 'CE', year: 2, credits: 3, teacherIdx: 8 },
  { name: 'Geotechnical Engineering',     code: 'CE203', deptCode: 'CE', year: 2, credits: 4, teacherIdx: 9 },
  { name: 'Hydraulics',                   code: 'CE204', deptCode: 'CE', year: 2, credits: 3, teacherIdx: 9 },
  // Year 3
  { name: 'Design of Steel Structures',   code: 'CE301', deptCode: 'CE', year: 3, credits: 4, teacherIdx: 8 },
  { name: 'Transportation Engineering',   code: 'CE302', deptCode: 'CE', year: 3, credits: 3, teacherIdx: 8 },
  { name: 'Environmental Engineering',    code: 'CE303', deptCode: 'CE', year: 3, credits: 3, teacherIdx: 9 },
  { name: 'Water Resources Engineering',  code: 'CE304', deptCode: 'CE', year: 3, credits: 3, teacherIdx: 9 },
  // Year 4
  { name: 'Construction Management',      code: 'CE401', deptCode: 'CE', year: 4, credits: 3, teacherIdx: 8 },
  { name: 'Advanced Structural Design',   code: 'CE402', deptCode: 'CE', year: 4, credits: 4, teacherIdx: 9 },
  { name: 'Earthquake Engineering',       code: 'CE403', deptCode: 'CE', year: 4, credits: 3, teacherIdx: 9 },
];

// Current academic term — odd semester (Y1→S1, Y2→S3, Y3→S5)
const CURRENT_TERM = {
  name: '2025-26 Odd Semester',
  year: 2025,
  semester: 1,
  startDate: new Date('2025-07-01'),
  endDate: new Date('2025-12-15'),
  isCurrent: true,
};

// Even term — used for Y4 that has progressed to Sem 8
const EVEN_TERM = {
  name: '2025-26 Even Semester',
  year: 2025,
  semester: 2,
  startDate: new Date('2026-01-05'),
  endDate: new Date('2026-06-30'),
  isCurrent: false,
};

// Year-4 Semester 8 subjects (created after semester progression)
// These replace the archived Sem 7 subjects
const Y4_SEM8_SUBJECTS = [
  // CSE Y4 Sem8
  { name: 'Deep Learning',            code: 'CS404', deptCode: 'CSE', year: 4, credits: 4, teacherIdx: 0 },
  { name: 'Cyber Security',           code: 'CS405', deptCode: 'CSE', year: 4, credits: 3, teacherIdx: 1 },
  { name: 'Project Work',             code: 'CS406', deptCode: 'CSE', year: 4, credits: 6, teacherIdx: 2 },
  // ECE Y4 Sem8
  { name: 'Antenna Design',           code: 'EC404', deptCode: 'ECE', year: 4, credits: 3, teacherIdx: 3 },
  { name: 'IoT Systems',              code: 'EC405', deptCode: 'ECE', year: 4, credits: 3, teacherIdx: 4 },
  { name: 'Project Work',             code: 'EC406', deptCode: 'ECE', year: 4, credits: 6, teacherIdx: 5 },
  // ME Y4 Sem8
  { name: 'Industrial Robotics',      code: 'ME404', deptCode: 'ME',  year: 4, credits: 3, teacherIdx: 6 },
  { name: 'Project Work',             code: 'ME405', deptCode: 'ME',  year: 4, credits: 6, teacherIdx: 7 },
  // CE Y4 Sem8
  { name: 'Smart Infrastructure',     code: 'CE404', deptCode: 'CE',  year: 4, credits: 3, teacherIdx: 8 },
  { name: 'Project Work',             code: 'CE405', deptCode: 'CE',  year: 4, credits: 6, teacherIdx: 9 },
];

// Open Electives — cross-department subjects added by sub-admins
const OPEN_ELECTIVES = [
  // CSE offers "Intro to AI" as open elective to ECE Year 3
  { name: 'Introduction to AI (Open Elective)',    code: 'OE-CS301', targetDeptCode: 'ECE', originDeptCode: 'CSE', year: 3, credits: 3, teacherIdx: 0 },
  // ECE offers "IoT Basics" as open elective to CSE Year 3
  { name: 'IoT Basics (Open Elective)',            code: 'OE-EC301', targetDeptCode: 'CSE', originDeptCode: 'ECE', year: 3, credits: 3, teacherIdx: 3 },
  // ME offers "3D Printing Tech" as open elective to CE Year 3
  { name: '3D Printing Technology (Open Elective)', code: 'OE-ME301', targetDeptCode: 'CE', originDeptCode: 'ME', year: 3, credits: 3, teacherIdx: 6 },
  // CE offers "Green Building" as open elective to ME Year 3
  { name: 'Green Building Design (Open Elective)',  code: 'OE-CE301', targetDeptCode: 'ME', originDeptCode: 'CE', year: 3, credits: 3, teacherIdx: 8 },
];

// ═══════════════════════════════════════════════════════
//  SEED RUNNER
// ═══════════════════════════════════════════════════════

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ Connected to MongoDB');

    // ── 1. Drop the entire database (removes stale indexes too) ──
    console.log('\n🗑  Dropping database...');
    await mongoose.connection.db.dropDatabase();
    console.log('  ✓ Database dropped — all collections & indexes removed');

    // ── 2. Academic Terms ──
    console.log('\n📅 Creating academic terms...');
    const term = await AcademicTerm.create(CURRENT_TERM);
    console.log(`  ✓ ${term.name}  (Year ${term.year}, Sem ${term.semester}, current: true)`);
    const evenTerm = await AcademicTerm.create(EVEN_TERM);
    console.log(`  ✓ ${evenTerm.name}  (Year ${evenTerm.year}, Sem ${evenTerm.semester}, current: false)`);

    // ── 3. Users ──
    console.log('\n👤 Creating users...');
    const admin = await User.create(ADMIN);
    console.log(`  ✓ Admin   : ${admin.email}  / ${ADMIN.password}`);

    // ── 4. Departments ──
    console.log('\n🏢 Creating departments...');
    const deptMap = {};
    for (const d of DEPARTMENTS) {
      const dept = await Department.create(d);
      deptMap[dept.code] = dept;
      console.log(`  ✓ ${dept.name} (${dept.code})`);
    }

    // ── 5. Sub-Admins (1 per department) ──
    console.log('\n🔑 Creating sub-admins...');
    const subAdminDocs = [];
    for (const sa of SUB_ADMINS) {
      const { deptCode, ...userData } = sa;
      const doc = await User.create({
        ...userData,
        password: 'SubAdmin@123',
        role: 'sub_admin',
        departmentId: deptMap[deptCode]._id,
      });
      subAdminDocs.push(doc);
      console.log(`  ✓ Sub-Admin: ${doc.firstName} ${doc.lastName}  (${doc.email})  Dept=${deptCode}`);
    }

    // ── 6. Teachers (with departmentId) ──
    const teacherDocs = [];
    for (const t of TEACHERS) {
      const { deptCode, ...userData } = t;
      const doc = await User.create({
        ...userData,
        password: 'Teacher@123',
        role: 'teacher',
        departmentId: deptMap[deptCode]._id,
      });
      doc._deptCode = deptCode;
      teacherDocs.push(doc);
      console.log(`  ✓ Teacher : ${doc.firstName} ${doc.lastName}  (${doc.email})  Dept=${deptCode}`);
    }

    // ── 7. Students (with departmentId — NO enrollments) ──
    const studentDocs = [];
    for (const s of STUDENTS) {
      const { deptCode, year, ...userData } = s;
      const doc = await User.create({
        ...userData,
        password: 'Student@123',
        role: 'student',
        departmentId: deptMap[deptCode]._id,
      });
      studentDocs.push(doc);
      console.log(`  ✓ Student : ${doc.firstName} ${doc.lastName}  (${doc.email})  Dept=${deptCode} Year=${year}`);
    }

    // ── 8. Courses (degree programs — 4) ──
    console.log('\n📚 Creating courses (degree programs)...');
    const courseMap = {};   // deptCode → courseDoc
    for (const c of COURSES) {
      const { deptCode, ...courseData } = c;
      const doc = await Course.create({
        ...courseData,
        departmentId: deptMap[deptCode]._id,
      });
      courseMap[deptCode] = doc;
      console.log(`  ✓ ${doc.name} (${doc.code})  → ${deptCode}, ${doc.duration}yr, ${doc.totalSemesters} sems`);
    }

    // ── 9. Classrooms (one per course × year = 16) ──
    // Y1-Y3 are on odd semester (current term)
    // Y4 has progressed to even semester (Sem 8)
    console.log('\n🏫 Creating classrooms...');
    const classroomMap = {};   // "CSE-1" → classroomDoc
    const deptCodes = ['CSE', 'ECE', 'ME', 'CE'];

    for (const dc of deptCodes) {
      for (let yr = 1; yr <= 4; yr++) {
        const firstSubj = SUBJECTS_DATA.find(s => s.deptCode === dc && s.year === yr);
        const creatorIdx = firstSubj.teacherIdx;

        // Y4 uses even term (Sem 8), Y1-Y3 use odd term
        const isY4 = yr === 4;
        const termToUse = isY4 ? evenTerm : term;
        const semLabel = isY4 ? 'EVEN' : 'ODD';
        const semNum = isY4 ? 8 : (2 * yr - 1);

        const classroom = await Classroom.create({
          name: `${courseMap[dc].name} — Year ${yr}`,
          code: `${dc}-Y${yr}-${termToUse.year}-${semLabel}`,
          description: `Year ${yr} classroom for ${courseMap[dc].name} (Semester ${semNum})`,
          courseId: courseMap[dc]._id,
          year: yr,
          section: `Y${yr}`,
          academicTermId: termToUse._id,
          createdBy: teacherDocs[creatorIdx]._id,
          visibility: 'public',
          maxStudents: 60,
        });

        classroomMap[`${dc}-${yr}`] = classroom;
        console.log(`  ✓ ${classroom.code}  |  ${courseMap[dc].code} Year ${yr}  |  Sem ${semNum}`);
      }
    }

    // ── 10. Teacher ClassMemberships ──
    console.log('\n👨‍🏫 Enrolling teachers in classrooms...');
    let teacherMemberCount = 0;
    const classroomTeachers = {};

    for (const s of SUBJECTS_DATA) {
      const key = `${s.deptCode}-${s.year}`;
      if (!classroomTeachers[key]) classroomTeachers[key] = new Set();
      classroomTeachers[key].add(s.teacherIdx);
    }
    // Also add Y4 Sem8 teachers
    for (const s of Y4_SEM8_SUBJECTS) {
      const key = `${s.deptCode}-${s.year}`;
      if (!classroomTeachers[key]) classroomTeachers[key] = new Set();
      classroomTeachers[key].add(s.teacherIdx);
    }

    for (const [key, teacherIdxSet] of Object.entries(classroomTeachers)) {
      const classroom = classroomMap[key];
      for (const ti of teacherIdxSet) {
        await ClassMembership.create({
          classroomId: classroom._id,
          userId: teacherDocs[ti]._id,
          role: 'teacher',
          status: 'approved',
          requestedBy: 'teacher',
          joinedAt: new Date(),
        });
        teacherMemberCount++;
      }
      console.log(`  ✓ ${classroom.code}  → ${teacherIdxSet.size} teacher(s)`);
    }

    // ── 11. Student ClassMemberships ──
    console.log('\n🎓 Enrolling students in classrooms...');
    let studentMemberCount = 0;

    for (let i = 0; i < STUDENTS.length; i++) {
      const s = STUDENTS[i];
      const key = `${s.deptCode}-${s.year}`;
      const classroom = classroomMap[key];
      if (!classroom) continue;

      await ClassMembership.create({
        classroomId: classroom._id,
        userId: studentDocs[i]._id,
        role: 'student',
        status: 'approved',
        requestedBy: 'student',
        joinedAt: new Date(),
      });
      studentMemberCount++;
      console.log(`  ✓ ${studentDocs[i].firstName} ${studentDocs[i].lastName} → ${classroom.code}`);
    }

    // ── 12. Subjects (Y1-Y3 active, Y4 Sem7 archived) + SubjectTeacher ──
    console.log('\n📖 Creating subjects & assigning teachers...');
    let subjectCount = 0;
    let stCount = 0;
    let archivedCount = 0;

    for (const s of SUBJECTS_DATA) {
      const classroom = classroomMap[`${s.deptCode}-${s.year}`];
      const oddSem = 2 * s.year - 1;
      const isY4 = s.year === 4;

      const subject = await Subject.create({
        name: s.name,
        code: s.code,
        classroomId: classroom._id,
        credits: s.credits,
        description: `${s.name} for ${s.deptCode} Year ${s.year}`,
        semester: oddSem,
        type: 'core',
        isArchived: isY4,            // Y4 Sem7 subjects are archived
        archivedAt: isY4 ? new Date('2025-12-15') : undefined,
        createdBy: subAdminDocs[deptCodes.indexOf(s.deptCode)]._id,
      });
      subjectCount++;
      if (isY4) archivedCount++;

      await SubjectTeacher.create({
        subjectId: subject._id,
        userId: teacherDocs[s.teacherIdx]._id,
        role: 'primary',
      });
      stCount++;

      const status = isY4 ? '(ARCHIVED — Sem7)' : `(Sem ${oddSem})`;
      console.log(`  ✓ ${s.code} ${s.name}  → ${teacherDocs[s.teacherIdx].firstName} ${teacherDocs[s.teacherIdx].lastName}  ${status}`);
    }

    // ── 13. Year 4 Semester 8 subjects (active — new semester) ──
    console.log('\n📖 Creating Year 4 Semester 8 subjects (new semester)...');
    let sem8Count = 0;

    for (const s of Y4_SEM8_SUBJECTS) {
      const classroom = classroomMap[`${s.deptCode}-${s.year}`];
      const subject = await Subject.create({
        name: s.name,
        code: s.code,
        classroomId: classroom._id,
        credits: s.credits,
        description: `${s.name} for ${s.deptCode} Year ${s.year} — Semester 8`,
        semester: 8,
        type: 'core',
        createdBy: subAdminDocs[deptCodes.indexOf(s.deptCode)]._id,
      });
      sem8Count++;

      await SubjectTeacher.create({
        subjectId: subject._id,
        userId: teacherDocs[s.teacherIdx]._id,
        role: 'primary',
      });
      stCount++;

      console.log(`  ✓ ${s.code} ${s.name}  → ${teacherDocs[s.teacherIdx].firstName} ${teacherDocs[s.teacherIdx].lastName}  (Sem 8 — ACTIVE)`);
    }

    // ── 14. Open Electives (cross-department subjects) ──
    console.log('\n🔀 Creating open elective subjects...');
    let oeCount = 0;

    for (const oe of OPEN_ELECTIVES) {
      const classroom = classroomMap[`${oe.targetDeptCode}-${oe.year}`];
      const oddSem = 2 * oe.year - 1;

      const subject = await Subject.create({
        name: oe.name,
        code: oe.code,
        classroomId: classroom._id,
        credits: oe.credits,
        description: `Open Elective from ${oe.originDeptCode} department`,
        semester: oddSem,
        type: 'open_elective',
        originDepartmentId: deptMap[oe.originDeptCode]._id,
        createdBy: subAdminDocs[deptCodes.indexOf(oe.targetDeptCode)]._id,
      });
      oeCount++;

      await SubjectTeacher.create({
        subjectId: subject._id,
        userId: teacherDocs[oe.teacherIdx]._id,
        role: 'primary',
      });
      stCount++;

      console.log(`  ✓ ${oe.code} ${oe.name}  → taught by ${teacherDocs[oe.teacherIdx].firstName} (from ${oe.originDeptCode}) in ${oe.targetDeptCode} Y${oe.year}`);
    }

    // ── 15. Lectures for Software Engineering (ECE Y3 + CSE Y3) ──
    const lectureSubjects = [
      { code: 'EC305', label: 'ECE Y3', teacherIdx: 4 },
      { code: 'CS303', label: 'CSE Y3', teacherIdx: 2 },
    ];

    for (const ls of lectureSubjects) {
      console.log(`\n🎬 Creating lectures for Software Engineering (${ls.label})...`);
      const seSubject = await Subject.findOne({ code: ls.code });
      if (seSubject) {
        const lectureSeedData = [
          { title: 'Introduction to Software Engineering',   lectureNumber: 1, videoPath: '../Py-proccessing/uploads/TE-COMP/Software_Engineering/L1.mp4', status: 'uploaded', isPublished: true, duration: 3600 },
          { title: 'Software Development Life Cycle',        lectureNumber: 2, videoPath: '', status: 'uploaded', isPublished: true, duration: 0 },
          { title: 'Requirements Engineering',               lectureNumber: 3, videoPath: '', status: 'uploaded', isPublished: true, duration: 0 },
          { title: 'Software Design Principles',             lectureNumber: 4, videoPath: '', status: 'uploaded', isPublished: true, duration: 0 },
          { title: 'UML Diagrams & Modeling',                lectureNumber: 5, videoPath: '', status: 'uploaded', isPublished: true, duration: 0 },
          { title: 'Software Testing Fundamentals',          lectureNumber: 6, videoPath: '', status: 'uploaded', isPublished: false, duration: 0 },
          { title: 'Agile Methodology',                     lectureNumber: 7, videoPath: '', status: 'uploaded', isPublished: false, duration: 0 },
          { title: 'Software Project Management',            lectureNumber: 8, videoPath: '', status: 'uploaded', isPublished: false, duration: 0 },
        ];

        for (const ld of lectureSeedData) {
          await Lecture.create({
            subjectId: seSubject._id,
            title: ld.title,
            lectureNumber: ld.lectureNumber,
            videoPath: ld.videoPath,
            status: ld.status,
            isPublished: ld.isPublished,
            duration: ld.duration,
            createdBy: teacherDocs[ls.teacherIdx]._id,
          });
          console.log(`  ✓ Lecture ${ld.lectureNumber}: ${ld.title}  (${ld.status})`);
        }
      } else {
        console.log(`  ⚠ Software Engineering subject (${ls.code}) not found — skipping lectures`);
      }
    }

    // ── Summary ──
    console.log('\n' + '═'.repeat(64));
    console.log('  SEED COMPLETE');
    console.log('═'.repeat(64));
    console.log(`
  Admin        : 1   (${ADMIN.email} / ${ADMIN.password})
  Sub-Admins   : ${subAdminDocs.length}   (password: SubAdmin@123)
  Teachers     : ${teacherDocs.length}  (password: Teacher@123)
  Students     : ${studentDocs.length}  (password: Student@123)
  Departments  : ${Object.keys(deptMap).length}   (CSE, ECE, ME, CE)
  Courses      : ${Object.keys(courseMap).length}   (BTCSE, BTECE, BTME, BTCE)
  Classrooms   : ${Object.keys(classroomMap).length}  (one per course × year)
  Subjects     : ${subjectCount + sem8Count + oeCount}  total
    - Active (Y1-Y3 odd sem) : ${subjectCount - archivedCount}
    - Archived (Y4 Sem7)     : ${archivedCount}
    - New (Y4 Sem8)          : ${sem8Count}
    - Open Electives         : ${oeCount}
  SubjectTeacher: ${stCount}
  Teacher Memberships: ${teacherMemberCount}
  Student Memberships: ${studentMemberCount}

  Semester Scenario:
    Year 1 → Sem 1 (ODD — active)
    Year 2 → Sem 3 (ODD — active)
    Year 3 → Sem 5 (ODD — active, has open electives)
    Year 4 → Sem 8 (EVEN — progressed! Sem7 subjects archived, Sem8 active)

  Sub-Admins (1 per department):
    CSE: ${subAdminDocs[0].email}
    ECE: ${subAdminDocs[1].email}
    ME : ${subAdminDocs[2].email}
    CE : ${subAdminDocs[3].email}
`);

    await mongoose.disconnect();
    console.log('✓ Disconnected from MongoDB\n');
    process.exit(0);
  } catch (err) {
    console.error('\n✗ Seed failed:', err.message);
    console.error(err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
