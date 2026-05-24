import mongoose from 'mongoose';

const lectureSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    videoPath: { type: String, default: '' },
    thumbnailPath: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    status: { type: String, enum: ['uploaded', 'processing', 'completed', 'failed'], default: 'uploaded' },
    progress: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
    duration: { type: Number, default: 0 },
    language: { type: String, default: 'en' },
    lectureNumber: { type: Number, default: 1 },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Lecture', lectureSchema);
