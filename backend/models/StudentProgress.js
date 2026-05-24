import mongoose from 'mongoose';

const studentProgressSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    quizAverage: { type: Number, default: 0 },
    quizzesTaken: { type: Number, default: 0 },
    assignmentAverage: { type: Number, default: 0 },
    assignmentsSubmitted: { type: Number, default: 0 },
    totalTimeSpent: { type: Number, default: 0 }, // in minutes
    overallScore: { type: Number, default: 0 },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    lastActive: { type: Date },
    lastCalculatedAt: { type: Date },
  },
  { timestamps: true }
);

studentProgressSchema.index({ studentId: 1, subjectId: 1 }, { unique: true });

export default mongoose.model('StudentProgress', studentProgressSchema);
