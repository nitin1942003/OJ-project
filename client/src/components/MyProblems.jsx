import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getUserProblems, deleteProblem } from '../services/problemService';

export const MyProblemsPage = () => {
  const [problems, setProblems] = useState([]);
  const location = useLocation();
  const [message, setMessage] = useState(location.state?.message || '');
  useEffect(() => {
    getUserProblems().then(setProblems).catch(() => setMessage('Failed to load your problems.'));
  }, []);
  const remove = async (id) => {
    if (!window.confirm('Delete this problem?')) return;
    try {
      await deleteProblem(id);
      setProblems((items) => items.filter((item) => item._id !== id));
      setMessage('Problem deleted.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to delete problem.');
    }
  };
  return <section className="mx-auto max-w-4xl space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">My problems</h1>
      <Link to="/problems/new" className="rounded bg-indigo-700 px-4 py-2 text-white">Create problem</Link>
    </div>
    {message && <p role="status">{message}</p>}
    {!problems.length && <p>No problems to display.</p>}
    {problems.map((problem) => <article key={problem._id} className="flex flex-wrap items-center gap-4 rounded border p-4">
      <Link className="mr-auto font-semibold text-blue-700" to={`/problems/${problem._id}`}>{problem.title}</Link>
      <Link className="text-blue-700" to={`/problems/${problem._id}/edit`}>Edit</Link>
      <button className="text-red-700" onClick={() => remove(problem._id)}>Delete</button>
    </article>)}
  </section>;
};
