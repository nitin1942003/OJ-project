import Draft from '../models/draft.js';
import Problem from '../models/problem.js';
import mongoose from 'mongoose';

const saveCode = async (req, res) => {
  const { code, problemId, language } = req.body;
  if (typeof code !== 'string' || !mongoose.isValidObjectId(problemId) ||
      !['cpp', 'py', 'java'].includes(language)) {
    return res.status(400).json({ message: 'Provide code, a problem and a supported language.' });
  }

  try {
    if (!await Problem.exists({ _id: problemId })) {
      return res.status(404).json({ message: 'Problem not found' });
    }
    const draft = await Draft.findOneAndUpdate(
      { userId: req.user, problemId, language },
      { $set: { code } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, message: 'Draft saved', language: draft.language });
  } catch (error) {
    console.error('Error saving draft:', error);
    res.status(500).json({ message: 'Failed to save draft' });
  }
};

export const loadCode = async (req, res) => {
  const { problemId, language } = req.body;
  if (!mongoose.isValidObjectId(problemId) || !['cpp', 'py', 'java'].includes(language)) {
    return res.status(400).json({ message: 'Provide a problem and a supported language.' });
  }

  try {
    const draft = await Draft.findOne({ userId: req.user, problemId, language }).select('code').lean();
    res.json({ language, code: draft?.code ?? null });
  } catch (error) {
    console.error('Error loading draft:', error);
    res.status(500).json({ message: 'Failed to load draft' });
  }
};

export default saveCode;
