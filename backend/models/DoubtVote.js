import mongoose from 'mongoose';

const doubtVoteSchema = new mongoose.Schema({
  doubtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doubt', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  voteType: { type: String, enum: ['upvote', 'downvote'], default: 'upvote' },
  createdAt: { type: Date, default: Date.now },
});

doubtVoteSchema.index({ doubtId: 1, userId: 1 }, { unique: true });

export default mongoose.model('DoubtVote', doubtVoteSchema);
