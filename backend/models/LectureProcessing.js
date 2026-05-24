import mongoose from 'mongoose';

const lectureProcessingSchema = new mongoose.Schema(
  {
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    audioPath: { type: String, default: '' },
    transcriptPath: { type: String, default: '' },
    visualsPath: { type: String, default: '' },
    translations: [{ type: mongoose.Schema.Types.Mixed }],
    instructorSpeakerId: { type: String, default: '' },
    speakerCount: { type: Number, default: 0 },
    topicCount: { type: Number, default: 0 },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

lectureProcessingSchema.index({ lectureId: 1, version: 1 }, { unique: true });

export default mongoose.model('LectureProcessing', lectureProcessingSchema);
