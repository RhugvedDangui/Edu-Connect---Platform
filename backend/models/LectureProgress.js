import mongoose from 'mongoose';

const lectureProgressSchema = new mongoose.Schema(
  {
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    watchedDuration: { type: Number, default: 0 }, // in seconds
    totalDuration: { type: Number, default: 0 },
    percentWatched: { type: Number, default: 0 },
    lastPosition: { type: Number, default: 0 }, // in seconds
    isCompleted: { type: Boolean, default: false },
    topicsViewed: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LectureTopic' }],
    notesDownloaded: { type: Boolean, default: false },
    translationUsed: { type: String },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

lectureProgressSchema.index({ lectureId: 1, studentId: 1 }, { unique: true });

export default mongoose.model('LectureProgress', lectureProgressSchema);
