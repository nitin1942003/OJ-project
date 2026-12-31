import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSubmission, getSubmissions } from '../services/problemService';

const labels = { AC: 'Accepted', WA: 'Wrong Answer', RE: 'Runtime Error', TLE: 'Time Limit Exceeded', CE: 'Compilation Error' };

function SubmissionRow({ item }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const load = async (event) => {
    if (!event.currentTarget.open || detail) return;
    try { setDetail(await getSubmission(item._id)); }
    catch { setError('Failed to load submission.'); }
  };
  return <details onToggle={load} className="rounded border p-4">
    <summary className="cursor-pointer">
      <span className="font-semibold">{item.problemId?.title || 'Deleted problem'}</span>
      {' · '}{labels[item.verdict] || item.verdict}{' · '}{item.language}{' · '}
      {new Date(item.createdAt).toLocaleString()}
    </summary>
    {item.problemId && <Link className="mt-2 block text-blue-700" to={`/problems/${item.problemId._id}`}>Open problem</Link>}
    {error && <p role="alert">{error}</p>}
    {detail && <pre className="mt-3 overflow-auto rounded bg-gray-100 p-3">{detail.code}</pre>}
  </details>;
}

export function SubmissionsPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getSubmissions().then(setItems).catch(() => setError('Failed to load submissions.'));
  }, []);
  return <section className="mx-auto max-w-4xl space-y-4">
    <h1 className="text-3xl font-bold">Submissions</h1>
    {error ? <p role="alert">{error}</p> : !items ? <p>Loading…</p> : !items.length ? <p>No submissions yet.</p> :
      items.map((item) => <SubmissionRow key={item._id} item={item}/>)}
  </section>;
}
