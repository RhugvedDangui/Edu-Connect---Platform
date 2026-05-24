import mongoose from 'mongoose';

const roleRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedRole: { type: String, enum: ['teacher'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'revoked'], default: 'pending' },
    justification: { type: String, required: true },
    documents: [{ type: mongoose.Schema.Types.Mixed }],
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNote: { type: String },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('RoleRequest', roleRequestSchema);
