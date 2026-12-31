import Submission from '../models/submission.js';
import User from '../models/user.js';

export async function getProgress(userId) {
  const [user, submissions] = await Promise.all([
    User.findById(userId).select('solvedProblems').lean(),
    Submission.find({ userId }).select('problemId verdict passed total createdAt').sort({ createdAt: -1 }).lean(),
  ]);
  const progress = new Map();
  for (const entry of submissions) {
    const id = String(entry.problemId);
    const current = progress.get(id);
    if (!current || (entry.verdict === 'AC' && current.status !== 'P')) {
      progress.set(id, {
        problemId: entry.problemId,
        status: entry.verdict === 'AC' ? 'P' : 'F',
        testCasesPassed: entry.passed,
        totalTestCases: entry.total,
      });
    }
  }
  for (const entry of user?.solvedProblems || []) {
    const id = String(entry.problemId);
    if (!progress.has(id)) {
      progress.set(id, {
        problemId: entry.problemId,
        status: entry.status,
        testCasesPassed: entry.testCasesPassed,
        totalTestCases: entry.totalTestCases,
      });
    }
  }
  return [...progress.values()];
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
