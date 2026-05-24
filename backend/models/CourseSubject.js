import mongoose from 'mongoose';

const courseSubjectSchema = new mongoose.Schema(
  {
    curriculumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum', required: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    semester: { type: Number, required: true },
    credits: { type: Number, required: true },
    type: { type: String, enum: ['core', 'elective', 'open_elective'], default: 'core' },
    description: { type: String, default: '' },
    syllabus: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

courseSubjectSchema.index({ curriculumId: 1, code: 1, semester: 1 }, { unique: true });

export default mongoose.model('CourseSubject', courseSubjectSchema);
