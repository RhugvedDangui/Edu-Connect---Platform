import mongoose from 'mongoose';

const topicMasterySchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'LectureTopic', required: true },
    masteryLevel: { type: String, enum: ['beginner', 'developing', 'proficient', 'mastered'], default: 'beginner' },
    score: { type: Number, default: 0 },
    timeSpent: { type: Number, default: 0 }, // in minutes
    attempts: { type: Number, default: 0 },
    quizScoresOnTopic: [{ type: Number }],
    lastAccessed: { type: Date },
  },
  { timestamps: true }
);

topicMasterySchema.index({ studentId: 1, topicId: 1 }, { unique: true });

export default mongoose.model('TopicMastery', topicMasterySchema);
