import { getProgress } from './progress.js';
import Problem from '../models/problem.js';
import User from '../models/user.js'; // Import the User model

// Get all problems (Do not send test cases in the response)
export const getProblems = async (req, res) => {
    try {
        // Exclude test cases from the response
        const problems = await Problem.find().select('-testCases');
        const progress = req.user ? await getProgress(req.user) : [];
        const statuses = new Map(progress.map((entry) => [String(entry.problemId), entry.status]));
        res.json(problems.map((problem) => ({
            ...problem.toObject(),
            status: statuses.get(String(problem._id)) || null,
        })));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error });
    }
};

export const getProblem = async (req, res) => {
    try {
        const userId = req.user; // Assuming authenticated user's ID is in req.user
        const problemId = req.params.id;

        // Fetch the problem from the database, excluding test cases
        const problem = await Problem.findById(problemId);
        if (!problem) {
            return res.status(404).json({ message: 'Problem not found' });
        }

        const user = await User.findById(userId).select('solvedProblems').lean();
        const legacy = user?.solvedProblems.find((entry) => String(entry.problemId) === problemId);
        const { testCases, ...details } = problem.toObject();
        const response = {
            ...details,
            samples: testCases.filter((testCase) => testCase.isSample),
            savedCode: legacy?.code || '',
        };

        res.json(response);
    } catch (error) {
        console.error('Error in getProblem:', error);
        res.status(500).json({ message: 'Server Error', error });
    }
};

// Get problems created by the authenticated user (Do not send test cases in the response)
export const getUserProblems = async (req, res) => {
    const userId = req.user; // Get userId from the request

    try {
        // Exclude test cases from the response
        //  problems = await Problem.find({ userId: userId }).select('-testCases'); //OLD
        const problems = await Problem.find({ userId: userId }); // Retrieve all problems created by the user
        res.json(problems);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error });
    }
};

// Create a new problem
export const createProblem = async (req, res) => {
    let { title, description, testCases, difficulty, tags, starterCode } = req.body;
    const userId = req.user;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    if (typeof testCases === 'string') {
        testCases = JSON.parse(testCases);
    }

    try {
        // Create the new problem
        const newProblem = new Problem({ title, description, testCases, difficulty, tags, starterCode, userId });
        const problem = await newProblem.save();
        res.status(201).json({ message: 'Problem created successfully' }); // Do not return the problem with test cases
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error });
    }
};

// Update a problem
export const updateProblem = async (req, res) => {
    const { id } = req.params;
    let { title, description, testCases, difficulty, tags, starterCode } = req.body;
    const userId = req.user;
  
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
  
    if (typeof testCases === 'string') {
      testCases = JSON.parse(testCases);
    }
  
    try {
      const problem = await Problem.findById(id);
  
      if (!problem) {
        return res.status(404).json({ message: 'Problem not found' });
      }
  
      // Check if the user is the creator
      if (problem.userId.toString() !== userId) {
        return res.status(403).json({
          message: 'Forbidden: You are not the owner of this problem',
        });
      }
  
      // Update the problem's title, description, and test cases
      problem.title = title || problem.title;
      problem.description = description || problem.description;
      problem.testCases = testCases || problem.testCases;
      if (difficulty !== undefined) problem.difficulty = difficulty;
      if (tags !== undefined) problem.tags = tags;
      if (starterCode !== undefined) problem.starterCode = starterCode;
  
      await problem.save();
  
      // Fetch the updated problem
      const updatedProblem = await Problem.findById(id);
  
      res.json(updatedProblem); // Return the updated problem
  
    } catch (error) {
      res.status(500).json({ message: 'Server Error', error });
    }
  };  

// Delete a problem
export const deleteProblem = async (req, res) => {
    const { id } = req.params;
    const userId = req.user;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
        const problem = await Problem.findById(id);

        if (!problem) {
            return res.status(404).json({ message: 'Problem not found' });
        }

        // Check if the user is the creator
        if (problem.userId.toString() !== userId) {
            return res.status(403).json({ message: 'Forbidden: You are not the owner of this problem' });
        }

        await Problem.findByIdAndDelete(id);
        res.json({ message: 'Problem deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error });
    }
};

export const getSolvedProblems = async (req, res) => {
    try {
        const progress = await getProgress(req.user);
        const problems = await Problem.find({ _id: { $in: progress.map((entry) => entry.problemId) } })
            .select('title').lean();
        const byId = new Map(problems.map((problem) => [String(problem._id), problem]));
        const solvedProblems = progress.filter((entry) => byId.has(String(entry.problemId)))
            .map((entry) => ({ ...entry, problemId: byId.get(String(entry.problemId)) }));
        res.json({ success: true, solvedProblems });
    } catch (error) {
        console.error('Error fetching progress:', error);
        res.status(500).json({ message: 'Failed to load progress' });
    }
};
