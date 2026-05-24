import mongoose from 'mongoose';

const subjectEnrollmentSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'removed'],
      default: 'pending',
    },
    requestMessage: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date },
  },
  { timestamps: true }
);

subjectEnrollmentSchema.index({ subjectId: 1, userId: 1 }, { unique: true });

export default mongoose.model('SubjectEnrollment', subjectEnrollmentSchema);
