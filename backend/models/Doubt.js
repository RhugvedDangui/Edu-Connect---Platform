import mongoose from 'mongoose';

const doubtSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'LectureTopic' },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    question: { type: String, required: true },
    attachments: [{ type: mongoose.Schema.Types.Mixed }],
    status: { type: String, enum: ['open', 'answered', 'resolved', 'closed'], default: 'open' },
    isAnonymous: { type: Boolean, default: false },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Doubt', doubtSchema);
