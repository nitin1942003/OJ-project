import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProblems } from '../services/problemService';
import { filterProblems } from '../utils/problemFilters';

export const ProblemsPage = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProblems().then((data) => {
      if (active) setProblems(Array.isArray(data) ? data : []);
    }).catch((err) => {
      if (active) setError(err.response?.data?.message || 'Failed to load problems.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const visible = useMemo(() => filterProblems(problems, { query, difficulty, status }),
    [problems, query, difficulty, status]);
  const reset = () => { setQuery(''); setDifficulty(''); setStatus(''); };

  return <section className="mx-auto max-w-6xl space-y-5">
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Practice</p>
      <h1 className="mt-1 text-3xl font-bold text-slate-900">Problems</h1>
      <p className="mt-1 text-slate-600">Browse problems and track your progress.</p>
    </div>
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <label className="min-w-48 flex-1 text-sm font-semibold text-slate-700">Search
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or tag"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal"/>
      </label>
      <label className="text-sm font-semibold text-slate-700">Difficulty
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
          <option value="">All difficulties</option>
          {['Easy', 'Medium', 'Hard'].map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="text-sm font-semibold text-slate-700">Status
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
          <option value="">All statuses</option>
          <option value="accepted">Accepted</option>
          <option value="attempted">Attempted</option>
          <option value="unattempted">Not attempted</option>
        </select>
      </label>
      {(query || difficulty || status) && <button onClick={reset} className="px-2 py-2 text-sm text-indigo-700 underline">Clear filters</button>}
    </div>
    {loading ? <p role="status">Loading problems…</p> : error ? <p role="alert">{error}{' '}
      <button onClick={() => setAttempt((n) => n + 1)} className="text-indigo-700 underline">Retry</button>
    </p> : !visible.length ? <p className="text-slate-600">{problems.length ? 'No problems match your filters.' : 'No problems available yet.'}</p> : <>
      <p className="text-sm text-slate-500">{visible.length} of {problems.length} problems</p>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full text-left">
          <thead className="bg-slate-100 text-sm text-slate-600"><tr>
            <th className="px-4 py-3">Problem</th><th className="px-4 py-3">Difficulty</th><th className="px-4 py-3">Status</th>
          </tr></thead>
          <tbody>{visible.map((problem) => <tr key={problem._id} className="border-t border-slate-200 hover:bg-slate-50">
            <td className="px-4 py-4">
              <Link to={`/problems/${problem._id}`} className="font-semibold text-indigo-700 hover:underline">{problem.title}</Link>
              {!!problem.tags?.length && <div className="mt-1 text-xs text-slate-500">{problem.tags.join(' · ')}</div>}
            </td>
            <td className="px-4 py-4 text-sm">{problem.difficulty || 'Medium'}</td>
            <td className="px-4 py-4 text-sm">{problem.status === 'P' ? 'Accepted' : problem.status ? 'Attempted' : 'Not attempted'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </>}
  </section>;
};
