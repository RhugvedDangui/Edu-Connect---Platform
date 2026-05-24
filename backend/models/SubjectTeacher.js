import mongoose from 'mongoose';

const subjectTeacherSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['primary', 'co_teacher', 'assistant'], default: 'primary' },
    assignedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

subjectTeacherSchema.index({ subjectId: 1, userId: 1 }, { unique: true });

export default mongoose.model('SubjectTeacher', subjectTeacherSchema);
