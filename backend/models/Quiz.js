import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    type: { type: String, enum: ['daily', 'weekly', 'unit', 'practice'], default: 'practice' },
    totalMarks: { type: Number, required: true },
    duration: { type: Number, required: true }, // minutes
    startTime: { type: Date },
    endTime: { type: Date },
    shuffleQuestions: { type: Boolean, default: false },
    showResults: { type: String, enum: ['immediately', 'after_deadline', 'manual'], default: 'immediately' },
    maxAttempts: { type: Number, default: 1 },
    passingScore: { type: Number, default: 40 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Quiz', quizSchema);
