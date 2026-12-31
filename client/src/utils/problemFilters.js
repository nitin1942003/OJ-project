export function filterProblems(problems, { query = '', difficulty = '', status = '' } = {}) {
  const term = query.trim().toLowerCase();
  return problems.filter((problem) => {
    const title = (problem.title || '').toLowerCase();
    const tags = (problem.tags || []).join(' ').toLowerCase();
    const matchesQuery = !term || title.includes(term) || tags.includes(term);
    const matchesDifficulty = !difficulty || (problem.difficulty || 'Medium') === difficulty;
    const currentStatus = problem.status === 'P' ? 'accepted' : problem.status ? 'attempted' : 'unattempted';
    return matchesQuery && matchesDifficulty && (!status || currentStatus === status);
  });
}
