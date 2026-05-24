import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: {
      type: String,
      enum: ['login', 'logout', 'view', 'create', 'update', 'delete', 'submit'],
      required: true,
    },
    resourceType: {
      type: String,
      enum: ['lecture', 'assignment', 'quiz', 'doubt', 'announcement', 'classroom'],
    },
    resourceId: { type: mongoose.Schema.Types.ObjectId },
    metadata: { type: mongoose.Schema.Types.Mixed },
    duration: { type: Number }, // in seconds
    ipAddress: { type: String },
    // TTL — 90-day retention
    expiresAt: { type: Date, default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) },
  },
  { timestamps: true }
);

activityLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('ActivityLog', activityLogSchema);
