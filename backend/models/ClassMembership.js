import mongoose from 'mongoose';

const classMembershipSchema = new mongoose.Schema(
  {
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['teacher', 'student'], default: 'student' },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'removed'], default: 'pending' },
    requestedBy: { type: String, enum: ['teacher', 'student'], default: 'student' },
    requestMessage: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date },
  },
  { timestamps: true }
);

classMembershipSchema.index({ classroomId: 1, userId: 1 }, { unique: true });

export default mongoose.model('ClassMembership', classMembershipSchema);
