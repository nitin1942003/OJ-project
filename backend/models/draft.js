import mongoose from 'mongoose';

const draftSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  language: { type: String, enum: ['cpp', 'py', 'java'], required: true },
  code: { type: String, default: '' },
}, { timestamps: true });

draftSchema.index({ userId: 1, problemId: 1, language: 1 }, { unique: true });

export default mongoose.model('Draft', draftSchema);
