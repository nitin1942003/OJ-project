import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getCatalog } from '../services/catalogService';
import { filterProblems } from '../utils/problemFilters';
import { Markdown } from './Markdown';

function useCatalog(id) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    getCatalog(id).then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Failed to load catalog.'); });
    return () => { active = false; };
  }, [id, attempt]);
  return { data, error, retry: () => setAttempt((n) => n + 1) };
}

function LoadState({ error, retry }) {
  return error ? <p role="alert">{error} <button className="text-indigo-700 underline" onClick={retry}>Retry</button></p>
    : <p role="status">Loading problems…</p>;
}

export function PublicCatalog() {
  const { data, error, retry } = useCatalog();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const visible = useMemo(() => filterProblems(data || [], { query, difficulty }), [data, query, difficulty]);
  return <section className="mx-auto max-w-5xl space-y-5">
    <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Practice</p>
      <h1 className="text-3xl font-bold">Problems</h1>
      <p className="text-slate-600">Explore problem statements and examples.</p>
    </div>
    <div className="flex flex-wrap gap-3 rounded-xl bg-slate-50 p-4">
      <label className="flex-1 text-sm font-semibold">Search
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or tag" className="mt-1 block w-full rounded border bg-white p-2"/>
      </label>
      <label className="text-sm font-semibold">Difficulty
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 block rounded border bg-white p-2">
          <option value="">All difficulties</option>
          {['Easy', 'Medium', 'Hard'].map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
    </div>
    {!data || error ? <LoadState error={error} retry={retry}/> : !visible.length ? <p>No matching problems.</p> :
      <div className="divide-y rounded-xl border">{visible.map((problem) => <article key={problem._id} className="flex items-center justify-between gap-4 p-4">
        <div><Link to={`/problems/${problem._id}`} className="font-semibold text-indigo-700 hover:underline">{problem.title}</Link>
          {!!problem.tags?.length && <p className="text-sm text-slate-500">{problem.tags.join(' · ')}</p>}
        </div>
        <span className="text-sm text-slate-600">{problem.difficulty || 'Medium'}</span>
      </article>)}</div>}
  </section>;
}

export function PublicProblem() {
  const { id } = useParams();
  const { data, error, retry } = useCatalog(id);
  if (!data || error) return <LoadState error={error} retry={retry}/>;
  return <article className="mx-auto max-w-3xl space-y-5">
    <Link to="/problems" className="text-sm text-indigo-700 hover:underline">← Problems</Link>
    <h1 className="text-3xl font-bold">{data.title}</h1>
    <p className="text-sm text-slate-600">{data.difficulty || 'Medium'}{data.tags?.length ? ' · ' + data.tags.join(' · ') : ''}</p>
    <Markdown text={data.description}/>
    {(data.samples || []).map((sample, index) => <section key={index} className="space-y-2 rounded-xl border bg-slate-50 p-4">
      <h2 className="font-semibold">{sample.title || `Example ${index + 1}`}</h2>
      <h3 className="text-sm font-semibold">Input</h3><pre className="whitespace-pre-wrap">{sample.input || '(empty)'}</pre>
      <h3 className="text-sm font-semibold">Expected output</h3><pre className="whitespace-pre-wrap">{sample.expectedOutput || '(empty)'}</pre>
    </section>)}
    <Link to="/login" className="inline-block rounded-lg bg-indigo-700 px-4 py-2 text-white">Log in to solve</Link>
  </article>;
}
