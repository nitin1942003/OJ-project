// Submissions are ordered newest first. An accepted result keeps a problem solved.
export function mergeProgress(submissions = [], legacy = []) {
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
  for (const entry of legacy) {
    const id = String(entry.problemId);
    const current = progress.get(id);
    if (!current || (entry.status === 'P' && current.status !== 'P')) {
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
