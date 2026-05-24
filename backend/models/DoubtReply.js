import mongoose from 'mongoose';

const doubtReplySchema = new mongoose.Schema(
  {
    doubtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doubt', required: true },
    parentReplyId: { type: mongoose.Schema.Types.ObjectId, ref: 'DoubtReply' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isAI: { type: Boolean, default: false },
    content: { type: String, required: true },
    attachments: [{ type: mongoose.Schema.Types.Mixed }],
    isAccepted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('DoubtReply', doubtReplySchema);
