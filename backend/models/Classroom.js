import mongoose from 'mongoose';

const classroomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    year: { type: Number, required: true },
    section: { type: String, default: 'A' },
    academicTermId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicTerm', required: true },
    curriculumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    visibility: { type: String, enum: ['public', 'invite_only', 'restricted'], default: 'public' },
    maxStudents: { type: Number, default: 60 },
    coverImage: { type: String, default: '' },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

classroomSchema.index({ courseId: 1, academicTermId: 1, section: 1 }, { unique: true });

export default mongoose.model('Classroom', classroomSchema);
