import mongoose from 'mongoose';

const quizQuestionSchema = new mongoose.Schema({
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'LectureTopic' },
  question: { type: String, required: true },
  type: { type: String, enum: ['mcq', 'true_false', 'short_answer', 'fill_blank'], default: 'mcq' },
  options: [{ type: mongoose.Schema.Types.Mixed }],
  correctAnswer: { type: mongoose.Schema.Types.Mixed, required: true },
  marks: { type: Number, default: 1 },
  explanation: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('QuizQuestion', quizQuestionSchema);
