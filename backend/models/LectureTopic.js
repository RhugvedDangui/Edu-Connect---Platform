import mongoose from 'mongoose';

const lectureTopicSchema = new mongoose.Schema(
  {
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    title: { type: String, required: true },
    summary: { type: String, default: '' },
    startTime: { type: Number, default: 0 },
    endTime: { type: Number, default: 0 },
    order: { type: Number, required: true },
    keyTerms: [{ type: String }],
    textbookReferences: [{ type: mongoose.Schema.Types.Mixed }],
    notesUrl: { type: String, default: '' },
    textbookMappingPath: { type: String, default: '' },
    diagramsDir: { type: String, default: '' },
    diagramCount: { type: Number, default: 0 },
    processingStatus: {
      type: String,
      enum: ['pending', 'generating', 'completed', 'failed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

lectureTopicSchema.index({ lectureId: 1, order: 1 }, { unique: true });

export default mongoose.model('LectureTopic', lectureTopicSchema);
