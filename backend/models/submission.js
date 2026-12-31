import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true, index: true },
  language: { type: String, enum: ['cpp', 'py', 'java'], required: true },
  code: { type: String, required: true },
  verdict: { type: String, required: true },
  passed: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  results: { type: [mongoose.Schema.Types.Mixed], default: [] },
}, { timestamps: true });

export default mongoose.model('Submission', submissionSchema);
