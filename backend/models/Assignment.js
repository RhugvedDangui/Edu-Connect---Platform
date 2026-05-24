import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    instructions: { type: String, default: '' },
    attachments: [{ type: mongoose.Schema.Types.Mixed }],
    dueDate: { type: Date, required: true },
    totalMarks: { type: Number, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isPublished: { type: Boolean, default: false },
    allowLateSubmission: { type: Boolean, default: false },
    latePenaltyPercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Assignment', assignmentSchema);
