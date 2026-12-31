import Problem from '../models/problem.js';

export const listCatalog = async (_req, res) => {
  try {
    const problems = await Problem.find().select('title difficulty tags').lean();
    res.json(problems);
  } catch (error) {
    console.error('Error loading catalog:', error);
    res.status(500).json({ message: 'Failed to load problem catalog' });
  }
};

export const getCatalogProblem = async (req, res) => {
  try {
    const problem = await Problem.findById(req.params.id)
      .select('title description difficulty tags testCases').lean();
    if (!problem) return res.status(404).json({ message: 'Problem not found' });
    const samples = (problem.testCases || []).filter((test) => test.isSample)
      .map(({ title, input, expectedOutput }) => ({ title, input, expectedOutput }));
    res.json({
      _id: problem._id, title: problem.title, description: problem.description,
      difficulty: problem.difficulty, tags: problem.tags, samples,
    });
  } catch (error) {
    console.error('Error loading catalog problem:', error);
    res.status(500).json({ message: 'Failed to load problem' });
  }
};
