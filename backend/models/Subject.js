import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    courseSubjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'CourseSubject' },
    name: { type: String, required: true },
    code: { type: String, required: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
    description: { type: String, default: '' },
    credits: { type: Number, default: 3 },
    semester: { type: Number },
    type: { type: String, enum: ['core', 'elective', 'open_elective'], default: 'core' },
    originDepartmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    syllabus: [{ type: String }],
    isActive: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
