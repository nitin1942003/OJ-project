import test from 'node:test';
import assert from 'node:assert/strict';
import saveCode, { loadCode } from '../controllers/save.js';
import Draft from '../models/draft.js';
import Problem from '../models/problem.js';

const problemId = '66c18d2485e217650e3fdc7d';
const user = '66c1992286f22c2f43c141dc';

async function call(handler, body) {
  let status = 200;
  let data;
  const res = {
    status(value) { status = value; return this; },
    json(value) { data = value; return this; },
  };
  await handler({ user, body }, res);
  return { status, data };
}

test('saves and loads separate language drafts', async (t) => {
  const records = new Map();
  const key = ({ userId, problemId, language }) => [userId, problemId, language].join('/');
  t.mock.method(Problem, 'exists', async () => true);
  t.mock.method(Draft, 'findOneAndUpdate', async (filter, update) => {
    const record = { ...filter, ...update.$set };
    records.set(key(filter), record);
    return record;
  });
  t.mock.method(Draft, 'findOne', (filter) => ({
    select() { return this; },
    async lean() { return records.get(key(filter)) || null; },
  }));

  for (const [language, code] of [['cpp', 'cpp code'], ['py', 'python code'], ['java', 'java code']]) {
    const result = await call(saveCode, { problemId, language, code });
    assert.equal(result.status, 200);
    assert.equal(result.data.language, language);
  }
  assert.equal(records.size, 3);
  for (const [language, code] of [['cpp', 'cpp code'], ['py', 'python code'], ['java', 'java code']]) {
    assert.deepEqual((await call(loadCode, { problemId, language })).data, { language, code });
  }
  await call(saveCode, { problemId, language: 'py', code: '' });
  assert.equal((await call(loadCode, { problemId, language: 'py' })).data.code, '');
  assert.equal((await call(loadCode, { problemId, language: 'cpp' })).data.code, 'cpp code');
  assert.equal((await call(saveCode, { problemId, code: 'missing language' })).status, 400);
});
