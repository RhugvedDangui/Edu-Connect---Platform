import mongoose from 'mongoose';

const curriculumSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    regulationType: { type: String, enum: ['cbcs', 'nep', 'autonomous', 'affiliated'], required: true },
    version: { type: String, required: true },
    effectiveFromYear: { type: Number, required: true },
    effectiveToYear: { type: Number },
    totalSemesters: { type: Number },
    totalCredits: { type: Number },
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Curriculum', curriculumSchema);
