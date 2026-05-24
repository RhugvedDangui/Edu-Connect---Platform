import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'assignment_posted', 'assignment_graded', 'quiz_available', 'quiz_graded',
        'doubt_replied', 'doubt_resolved', 'announcement', 'class_joined',
        'class_removed', 'lecture_uploaded', 'lecture_processed', 'role_approved',
        'role_rejected',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedModel: {
      type: String,
      enum: ['Assignment', 'Quiz', 'Doubt', 'Announcement', 'Lecture', 'Classroom', 'RoleRequest'],
    },
    relatedId: { type: mongoose.Schema.Types.ObjectId },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    // TTL — 30-day retention
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
  },
  { timestamps: true }
);

notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Notification', notificationSchema);
