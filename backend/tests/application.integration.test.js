import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import mongoose from 'mongoose';
import Problem from '../models/problem.js';
import Draft from '../models/draft.js';
import Submission from '../models/submission.js';
import { listCatalog, getCatalogProblem } from '../controllers/catalog.js';
import saveCode, { loadCode } from '../controllers/save.js';
import { getProgress, listSubmissions } from '../controllers/progress.js';

config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

async function call(handler, req = {}) {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.data = data; return this; },
  };
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  return res.data;
}

test('catalog, drafts and submission progress work together', {
  skip: !process.env.TEST_MONGO_URI && 'Set TEST_MONGO_URI to a test MongoDB instance',
}, async () => {
  const dbName = 'runitin_test_' + randomUUID().replaceAll('-', '').slice(0, 24);
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName, serverSelectionTimeoutMS: 5000 });
  try {
    await Draft.init();
    const user = new mongoose.Types.ObjectId().toString();
    const problem = await Problem.create({
      userId: user, title: 'Sum', description: 'Add two numbers', difficulty: 'Easy', tags: ['Math'],
      testCases: [
        { title: 'Example', input: '1 2', expectedOutput: '3', isSample: true },
        { input: '4 5', expectedOutput: '9', isSample: false },
      ],
    });
    const problemId = String(problem._id);
    const catalog = await call(listCatalog);
    assert.equal(catalog.length, 1);
    assert.equal(catalog[0].title, 'Sum');
    assert.equal(catalog[0].testCases, undefined);
    const detail = await call(getCatalogProblem, { params: { id: problemId } });
    assert.deepEqual(detail.samples, [{ title: 'Example', input: '1 2', expectedOutput: '3' }]);

    for (const [language, code] of [['cpp', 'int main() {}'], ['py', 'print(3)']]) {
      await call(saveCode, { user, body: { problemId, language, code } });
      assert.deepEqual(await call(loadCode, { user, body: { problemId, language } }), { language, code });
    }
    await Submission.create({ userId: user, problemId, language: 'py', code: 'print(3)',
      verdict: 'AC', passed: 2, total: 2 });
    const progress = await getProgress(user);
    assert.equal(progress[0].status, 'P');
    const submissions = await call(listSubmissions, { user });
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].problemId.title, 'Sum');
  } finally {
    try {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  }
});
