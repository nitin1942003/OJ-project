import test from 'node:test';
import assert from 'node:assert/strict';
import { DraftSaveError, submitWithDraft } from '../src/utils/submitWithDraft.js';

const payload = { problemId: 'problem', language: 'py', code: 'print(1)' };

test('saves the selected language before submitting the same code', async () => {
  const calls = [];
  const result = await submitWithDraft(payload, {
    saveDraft: async (value) => { calls.push(['save', value]); },
    onSaved: () => { calls.push(['saved']); },
    submitCode: async (value) => { calls.push(['submit', value]); return { verdict: 'WA' }; },
  });
  assert.deepEqual(calls, [['save', payload], ['saved'], ['submit', payload]]);
  assert.deepEqual(result, { verdict: 'WA' });
});

test('does not submit when saving fails', async () => {
  const failure = new Error('offline');
  let submitted = false;
  await assert.rejects(submitWithDraft(payload, {
    saveDraft: async () => { throw failure; },
    submitCode: async () => { submitted = true; },
  }), (error) => error instanceof DraftSaveError && error.cause === failure);
  assert.equal(submitted, false);
});

test('propagates submission errors after saving', async () => {
  const failure = new Error('judge unavailable');
  let saved = false;
  await assert.rejects(submitWithDraft(payload, {
    saveDraft: async () => { saved = true; },
    submitCode: async () => { throw failure; },
  }), (error) => error === failure);
  assert.equal(saved, true);
});
