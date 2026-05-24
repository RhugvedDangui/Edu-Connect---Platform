import Doubt from '../models/Doubt.js';
import DoubtReply from '../models/DoubtReply.js';
import DoubtVote from '../models/DoubtVote.js';

// @desc    Create a doubt
export const createDoubt = async (req, res) => {
  try {
    const doubt = await Doubt.create({ ...req.body, studentId: req.user.id });
    res.status(201).json({ success: true, data: doubt });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating doubt', error: error.message });
  }
};

// @desc    Get doubts for a subject
export const getDoubtsBySubject = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { subjectId: req.params.subjectId };
    if (status) filter.status = status;

    const doubts = await Doubt.find(filter)
      .populate('studentId', 'firstName lastName')
      .populate('topicId', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Doubt.countDocuments(filter);

    // Get reply counts and vote counts
    const enriched = await Promise.all(
      doubts.map(async (d) => {
        const replyCount = await DoubtReply.countDocuments({ doubtId: d._id });
        const votes = await DoubtVote.aggregate([
          { $match: { doubtId: d._id } },
          {
            $group: {
              _id: null,
              upvotes: { $sum: { $cond: [{ $eq: ['$voteType', 'upvote'] }, 1, 0] } },
              downvotes: { $sum: { $cond: [{ $eq: ['$voteType', 'downvote'] }, 1, 0] } },
            },
          },
        ]);
        const voteData = votes[0] || { upvotes: 0, downvotes: 0 };
        return { ...d.toObject(), replyCount, ...voteData };
      })
    );

    res.status(200).json({ success: true, data: enriched, total, page: Number(page), limit: Number(limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching doubts' });
  }
};

// @desc    Get single doubt with replies
export const getDoubt = async (req, res) => {
  try {
    const doubt = await Doubt.findById(req.params.id)
      .populate('studentId', 'firstName lastName')
      .populate('topicId', 'title')
      .populate('subjectId', 'name code');

    if (!doubt) return res.status(404).json({ success: false, message: 'Doubt not found' });

    const replies = await DoubtReply.find({ doubtId: doubt._id })
      .populate('userId', 'firstName lastName role')
      .sort({ createdAt: 1 });

    const votes = await DoubtVote.aggregate([
      { $match: { doubtId: doubt._id } },
      {
        $group: {
          _id: null,
          upvotes: { $sum: { $cond: [{ $eq: ['$voteType', 'upvote'] }, 1, 0] } },
          downvotes: { $sum: { $cond: [{ $eq: ['$voteType', 'downvote'] }, 1, 0] } },
        },
      },
    ]);

    // Get user's vote
    const myVote = await DoubtVote.findOne({ doubtId: doubt._id, userId: req.user.id });

    res.status(200).json({
      success: true,
      data: {
        ...doubt.toObject(),
        replies,
        votes: votes[0] || { upvotes: 0, downvotes: 0 },
        myVote: myVote?.voteType || null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching doubt' });
  }
};

// @desc    Reply to a doubt
export const replyToDoubt = async (req, res) => {
  try {
    const reply = await DoubtReply.create({
      doubtId: req.params.id,
      userId: req.user.id,
      content: req.body.content,
      parentReplyId: req.body.parentReplyId || undefined,
      attachments: req.body.attachments || [],
    });

    const populated = await reply.populate('userId', 'firstName lastName role');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error replying to doubt', error: error.message });
  }
};

// @desc    Vote on a doubt
export const voteDoubt = async (req, res) => {
  try {
    const { voteType } = req.body; // 'upvote' or 'downvote'
    const existing = await DoubtVote.findOne({ doubtId: req.params.id, userId: req.user.id });

    if (existing) {
      if (existing.voteType === voteType) {
        // Remove vote (toggle off)
        await existing.deleteOne();
        return res.status(200).json({ success: true, message: 'Vote removed' });
      }
      // Change vote
      existing.voteType = voteType;
      await existing.save();
      return res.status(200).json({ success: true, data: existing });
    }

    const vote = await DoubtVote.create({
      doubtId: req.params.id,
      userId: req.user.id,
      voteType,
    });
    res.status(201).json({ success: true, data: vote });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error voting' });
  }
};

// @desc    Mark doubt as resolved
export const resolveDoubt = async (req, res) => {
  try {
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: 'Doubt not found' });

    // Only author or teacher can resolve
    if (doubt.studentId.toString() !== req.user.id && req.user.role === 'student') {
      return res.status(403).json({ success: false, message: 'Not authorized to resolve this doubt' });
    }

    doubt.status = 'resolved';
    await doubt.save();

    // Mark accepted reply if provided
    if (req.body.acceptedReplyId) {
      await DoubtReply.findByIdAndUpdate(req.body.acceptedReplyId, { isAccepted: true });
    }

    res.status(200).json({ success: true, data: doubt });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error resolving doubt' });
  }
};
