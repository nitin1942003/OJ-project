import Problem from "../models/problem.js";
import Submission from "../models/submission.js";
import { buildJudgeReport, executeJob, isSupportedLanguage, LIMITS } from "../helpers/runner.js";

const judge = async (req, res) => {
    const { language = 'cpp', code, problemId } = req.body;
    const userId = req.user;

    if (!code || !String(code).trim()) {
        return res.status(400).json({ success: false, message: "Empty code" });
    }
    if (String(code).length > LIMITS.MAX_CODE_CHARS) {
        return res.status(400).json({ success: false, message: "Code is too long" });
    }
    if (!isSupportedLanguage(language)) {
        return res.status(400).json({ success: false, message: "Unsupported language" });
    }
    if (!problemId) {
        return res.status(400).json({ success: false, message: "Missing problem id" });
    }

    try {
        const problem = await Problem.findById(problemId);
        if (!problem) {
            return res.status(404).json({ success: false, message: "Problem not found" });
        }
        if (!problem.testCases.length) {
            return res.status(400).json({ success: false, message: "This problem has no test cases" });
        }

        const job = await executeJob({
            language,
            code,
            inputs: problem.testCases.map((testCase) => testCase.input),
        });
        const report = buildJudgeReport(problem.testCases, job);

        const submission = await Submission.create({
            userId, problemId, language, code,
            verdict: report.verdict,
            passed: report.passed,
            total: report.total,
            results: report.results,
        });
        res.json({ ...report, submissionId: submission._id });
    } catch (error) {
        console.error('Error in judge function:', error);
        res.status(500).json({ success: false, message: "An error occurred while judging" });
    }
};

export default judge;
