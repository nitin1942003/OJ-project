import Submission from '../models/submission.js';
import User from '../models/user.js';
import { mergeProgress } from '../utils/mergeProgress.js';

export async function getProgress(userId) {
  const [user, submissions] = await Promise.all([
    User.findById(userId).select('solvedProblems').lean(),
    Submission.find({ userId }).select('problemId verdict passed total createdAt').sort({ createdAt: -1 }).lean(),
  ]);
  return mergeProgress(submissions, user?.solvedProblems || []);
}

export const listSubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({ userId: req.user })
      .select('-code -results')
      .populate('problemId', 'title')
      .sort({ createdAt: -1 }).lean();
    res.json(submissions);
  } catch (error) {
    console.error('Error listing submissions:', error);
    res.status(500).json({ message: 'Failed to load submissions' });
  }
};

export const getSubmission = async (req, res) => {
  try {
    const submission = await Submission.findOne({ _id: req.params.id, userId: req.user })
      .populate('problemId', 'title').lean();
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    res.json(submission);
  } catch (error) {
    console.error('Error loading submission:', error);
    res.status(500).json({ message: 'Failed to load submission' });
  }
};
