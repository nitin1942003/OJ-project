import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createProblem, getUserProblems, updateProblem } from '../services/problemService';
import { Markdown } from './Markdown';

const blankCase = (isSample = false) => ({ title: '', input: '', expectedOutput: '', isSample });
const field = 'block w-full rounded border p-2';

export function ProblemEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cases, setCases] = useState([blankCase(true)]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [tags, setTags] = useState('');
  const [starterCode, setStarterCode] = useState({ cpp: '', py: '', java: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    if (!id) return () => { active = false; };
    setLoading(true);
    setLoadError('');
    getUserProblems().then((items) => {
      if (!active) return;
      const problem = items.find((item) => item._id === id);
      if (!problem) { setLoadError('Problem not found.'); return; }
      setTitle(problem.title);
      setDescription(problem.description);
      setCases(problem.testCases || []);
      setDifficulty(problem.difficulty || 'Medium');
      setTags((problem.tags || []).join(', '));
      setStarterCode({ cpp: '', py: '', java: '', ...problem.starterCode });
    }).catch(() => active && setLoadError('Failed to load problem.'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id, loadAttempt]);
  const changeCase = (index, key, value) => setCases((previous) =>
    previous.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const payload = { title, description, testCases: cases, difficulty, starterCode,
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean) };
      if (id) await updateProblem(id, payload);
      else await createProblem(payload);
      navigate('/profile/my', { state: { message: id ? 'Problem updated.' : 'Problem created.' } });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to save problem.');
    } finally { setSaving(false); }
  };
  if (loading) return <p role="status">Loading problem…</p>;
  if (id && loadError) return <div className="space-y-3">
    <p role="alert">{loadError}</p>
    <button className="text-indigo-700 underline" onClick={() => setLoadAttempt((n) => n + 1)}>Retry</button>
    <Link className="ml-4 text-indigo-700 underline" to="/my-problems">Back to My problems</Link>
  </div>;
  return <form onSubmit={submit} className="mx-auto max-w-4xl space-y-4">
    <Link to="/my-problems" className="text-sm text-indigo-700 hover:underline">← My problems</Link>
    <h1 className="text-3xl font-bold">{id ? 'Edit problem' : 'Create problem'}</h1>
    {message && <p role="alert" className="text-red-700">{message}</p>}
    <label className="block">Title<input required value={title} onChange={(e) => setTitle(e.target.value)} className={field}/></label>
    <label className="block">Statement (Markdown)<textarea required rows={8} value={description} onChange={(e) => setDescription(e.target.value)} className={field}/></label>
    <section className="rounded border p-4"><h2 className="mb-2 font-semibold">Statement preview</h2><Markdown text={description}/></section>
    <label className="block">Difficulty
      <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={field}>
        {['Easy', 'Medium', 'Hard'].map((value) => <option key={value}>{value}</option>)}
      </select>
    </label>
    <label className="block">Tags, separated by commas<input value={tags} onChange={(e) => setTags(e.target.value)} className={field}/></label>
    <details className="rounded border p-4">
      <summary className="cursor-pointer font-semibold">Starter code</summary>
      {Object.entries(starterCode).map(([language, code]) => <label key={language} className="mt-2 block">{language}
        <textarea value={code || ''} onChange={(e) => setStarterCode((previous) => ({ ...previous, [language]: e.target.value }))} className={field + ' font-mono'}/>
      </label>)}
    </details>
    <h2 className="text-xl font-semibold">Test cases</h2>
    <p className="text-sm text-slate-600">Mark a test as a public sample to show its input and expected output in the problem statement.</p>
    {cases.map((item, index) => <fieldset key={index} className="space-y-2 rounded border p-4">
      <legend className="px-2 font-semibold">Test {index + 1}</legend>
      <label className="block">Title<input value={item.title || ''} onChange={(e) => changeCase(index, 'title', e.target.value)} className={field}/></label>
      <label className="block">Input<textarea value={item.input} onChange={(e) => changeCase(index, 'input', e.target.value)} className={field}/></label>
      <label className="block">Expected output<textarea value={item.expectedOutput} onChange={(e) => changeCase(index, 'expectedOutput', e.target.value)} className={field}/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={!!item.isSample} onChange={(e) => changeCase(index, 'isSample', e.target.checked)}/> Public sample</label>
      <button type="button" className="text-red-700" onClick={() => setCases((previous) => previous.filter((_, i) => i !== index))}>Remove test</button>
    </fieldset>)}
    <div className="flex flex-wrap gap-4">
      <button type="button" className="rounded border px-3 py-2" onClick={() => setCases((previous) => [...previous, blankCase()])}>Add test</button>
      <button disabled={saving || (!!id && !title)} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save problem'}</button>
    </div>
  </form>;
}
