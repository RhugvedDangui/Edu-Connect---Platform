import mongoose from 'mongoose';

const courseEnrollmentSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    academicTermId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicTerm', required: true },
    curriculumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum' },
    enrollmentType: { type: String, enum: ['regular', 'lateral', 'elective'], default: 'regular' },
    status: { type: String, enum: ['active', 'completed', 'dropped', 'suspended'], default: 'active' },
    enrolledAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

courseEnrollmentSchema.index({ courseId: 1, studentId: 1, academicTermId: 1 }, { unique: true });

export default mongoose.model('CourseEnrollment', courseEnrollmentSchema);
