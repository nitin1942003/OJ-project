import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EditorModule from 'react-simple-code-editor';
import { Markdown } from './Markdown';
import { highlightCode } from '../utils/highlightCode';
import { DraftSaveError, submitWithDraft } from '../utils/submitWithDraft';
import './ProblemWorkspace.css';
import { getProblem, run, judge, save, loadDraft } from '../services/problemService';

const Editor = EditorModule.default ?? EditorModule;

const languages = { cpp: 'C++', py: 'Python', java: 'Java' };
const labels = { AC: 'Accepted', WA: 'Wrong Answer', RE: 'Runtime Error', TLE: 'Time Limit Exceeded', CE: 'Compilation Error' };

export const ProblemDetailPage = () => {
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [language, setLanguage] = useState('cpp');
  const [drafts, setDrafts] = useState({});
  const draftCache = useRef({});
  const [draftError, setDraftError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [input, setInput] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [resultTab, setResultTab] = useState('run');

  useEffect(() => {
    let active = true;
    setProblem(null);
    draftCache.current = {};
    setDrafts({});
    setDraftError(null);
    setLoadError('');
    setRunResult(null);
    setSubmission(null);
    setNotice('');
    setLanguage('cpp');
    setInput('');
    setResultTab('run');
    getProblem(id).then((data) => {
      if (!active) return;
      setProblem(data);
    }).catch((error) => {
      if (active) setLoadError(error.response?.data?.message || 'Failed to load problem.');
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!problem || problem._id !== id || Object.hasOwn(draftCache.current, language)) return;
    let active = true;
    setDraftError(null);
    loadDraft(id, language).then(({ code }) => {
      if (!active) return;
      const initial = code ?? (language === 'cpp' && problem.savedCode
        ? problem.savedCode : problem.starterCode?.[language] || '');
      draftCache.current[language] = initial;
      setDrafts({ ...draftCache.current });
    }).catch((error) => {
      if (active) setDraftError({ language, message: error.response?.data?.message || 'Failed to load draft.' });
    });
    return () => { active = false; };
  }, [id, language, problem, retry]);

  const updateDraft = (code) => {
    draftCache.current[language] = code;
    setDrafts({ ...draftCache.current });
  };
  const draftReady = Object.hasOwn(drafts, language);

  const request = async (kind) => {
    setBusy(kind);
    if (kind === 'run' || kind === 'submit') setResultTab(kind);
    if (kind === 'submit') setSubmission(null);
    setNotice('');
    const payload = { problemId: id, language, code: drafts[language] || '' };
    try {
      if (kind === 'save') {
        const result = await save(payload);
        setNotice(`${languages[result.language] || languages[payload.language]} draft saved.`);
      } else if (kind === 'run') {
        setRunResult(await run({ ...payload, input }));
      } else {
        if (!payload.code.trim()) {
          setSubmission({ error: true, message: 'Write some code before submitting.' });
          return;
        }
        const result = await submitWithDraft(payload, {
          saveDraft: save,
          submitCode: judge,
          onSaved: () => setNotice(`${languages[language]} draft saved automatically.`),
        });
        setSubmission(result);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Request failed. Please try again.';
      if (kind === 'run') setRunResult({ message, success: false });
      else if (kind === 'submit') {
        const detail = error instanceof DraftSaveError
          ? `Draft was not saved. ${error.cause?.response?.data?.message || 'Please retry.'}`
          : message;
        setSubmission({ message: detail, error: true });
      }
      else setNotice(message);
    } finally {
      setBusy('');
    }
  };

  if (loadError) return <p role="alert">{loadError}</p>;
  if (!problem) return <p>Loading problem…</p>;

  return (
    <div className="workspace">
      <div className="workspace-breadcrumb">
        <Link to="/problems">← Problems</Link>
        <span aria-hidden="true">/</span>
        <span className="workspace-crumb-title">{problem.title}</span>
      </div>
      <div className="workspace-grid">
        <section className="workspace-card statement-card" aria-labelledby="statement-title">
          <div className="statement-heading">
            <div className="workspace-eyebrow">Problem statement</div>
            <h1 id="statement-title">{problem.title}</h1>
            <div className="workspace-tags">
              {problem.difficulty && <span className="difficulty-tag">{problem.difficulty}</span>}
              {(problem.tags || []).map((tag) => <span className="topic-tag" key={tag}>{tag}</span>)}
            </div>
          </div>
          <div className="statement-body"><Markdown text={problem.description}/></div>
          {(problem.samples || []).length > 0 && <div className="samples-section">
            <h2>Examples</h2>
            {problem.samples.map((sample, index) => (
              <article className="sample-card" key={sample._id || index}>
                <h3>{sample.title || `Example ${index + 1}`}</h3>
                <div className="sample-label">Input</div>
                <pre>{sample.input || '(empty)'}</pre>
                <div className="sample-label">Expected output</div>
                <pre>{sample.expectedOutput || '(empty)'}</pre>
              </article>
            ))}
          </div>}
        </section>

        <section className="workspace-card editor-card" aria-labelledby="editor-title">
            <div className="editor-toolbar">
              <div>
                <div className="workspace-eyebrow">Workspace</div>
                <h2 id="editor-title">Code editor</h2>
              </div>
              <label className="language-picker">
                <span>Language</span>
                <select value={language} disabled={!!busy} onChange={(e) => setLanguage(e.target.value)}>
                  {Object.entries(languages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            <div className="editor-surface">
              {draftReady ? <Editor
                value={drafts[language] || ''}
                onValueChange={updateDraft}
                highlight={(code) => highlightCode(code, language)}
                padding={20}
                textareaId="code-editor"
                textareaClassName="workspace-code-input"
                style={{ fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', fontSize: 14, lineHeight: 1.6, minHeight: 'clamp(300px, 40vh, 520px)', color: '#dbe5f5' }}
              /> : draftError?.language === language ? (
                <p className="editor-message" role="alert">{draftError.message} <button onClick={() => setRetry((value) => value + 1)}>Retry</button></p>
              ) : <p className="editor-message" role="status">Loading {languages[language]} draft…</p>}
            </div>
            <div className="editor-actions">
              <button disabled={!!busy || !draftReady} className="action-secondary" onClick={() => request('save')}>{busy === 'save' ? 'Saving…' : 'Save draft'}</button>
              <div className="primary-actions">
                <button disabled={!!busy || !draftReady} className="action-run" onClick={() => request('run')}>{busy === 'run' ? 'Running…' : '▶ Run'}</button>
                <button disabled={!!busy || !draftReady} className="action-submit" onClick={() => request('submit')}>{busy === 'submit' ? 'Submitting…' : 'Submit'}</button>
              </div>
            </div>
            {notice && <p className="workspace-notice" role="status">{notice}</p>}
          </section>

        <section className="workspace-card results-card" aria-label="Execution results">
            <div className="results-tabs" role="tablist" aria-label="Results">
              <button role="tab" id="run-tab" aria-selected={resultTab === 'run'} aria-controls="run-panel" onClick={() => setResultTab('run')}>Run tests</button>
              <button role="tab" id="submit-tab" aria-selected={resultTab === 'submit'} aria-controls="submit-panel" onClick={() => setResultTab('submit')}>Submission</button>
            </div>
            {resultTab === 'run' ? <div className="results-body" role="tabpanel" id="run-panel" aria-labelledby="run-tab">
              <div className="run-input">
                <label className="result-label" htmlFor="custom-input">Custom input</label>
                <textarea id="custom-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Enter input for your program" />
              </div>
              {runResult ? <div className="run-output" role="status">
                <p className={runResult.success ? 'result-success' : 'result-failure'}>{runResult.message || labels[runResult.verdict] || (runResult.success ? 'Finished' : 'Run failed')}</p>
                <div className="output-grid">
                  <div><h3>Standard output</h3><pre>{runResult.output || '(empty)'}</pre></div>
                  <div><h3>Standard error</h3><pre>{runResult.stderr || '(empty)'}</pre></div>
                </div>
              </div> : <p className="results-empty">Run your code to see output here.</p>}
            </div> : <div className="results-body" role="tabpanel" id="submit-panel" aria-labelledby="submit-tab">
              {!submission ? <p className="results-empty">{busy === 'submit' ? 'Judging submission…' : 'Submit your code to see the verdict.'}</p> : <div role="status">
                <p className={submission.verdict === 'AC' ? 'result-success' : 'result-failure'}>
                  {submission.error ? submission.message : (labels[submission.verdict] || submission.message || 'Finished')}
                  {submission.total != null && ` (${submission.passed}/${submission.total})`}
                </p>
                {(submission.results || []).map((result, index) => (
                  <details className="test-result" key={index}>
                    <summary>Test {index + 1} · {labels[result.verdict] || 'Finished'}</summary>
                    {result.isSample ? <div className="test-details">
                      <p>Input: {result.input}</p><p>Expected: {result.expectedOutput}</p>
                      <p>Your output: {result.userOutput}</p>{result.stderr && <p>Error: {result.stderr}</p>}
                    </div> : <p className="test-details">This is a hidden test. Only its verdict is available.</p>}
                  </details>
                ))}
              </div>}
            </div>}
        </section>
      </div>
    </div>
  );
};
