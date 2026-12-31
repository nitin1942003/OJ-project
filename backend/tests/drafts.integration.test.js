import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import mongoose from 'mongoose';
import saveCode, { loadCode } from '../controllers/save.js';
import Draft from '../models/draft.js';
import Problem from '../models/problem.js';

// Existing environment variables take precedence over backend/.env.
config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

async function call(handler, user, body) {
  let status = 200;
  let data;
  const res = {
    status(value) { status = value; return this; },
    json(value) { data = value; return this; },
  };
  await handler({ user, body }, res);
  return { status, data };
}

test('drafts persist separately in MongoDB', {
  skip: !process.env.TEST_MONGO_URI && 'Set TEST_MONGO_URI to a test MongoDB instance',
}, async () => {
  const dbName = 'runitin_test_' + randomUUID().replaceAll('-', '').slice(0, 24);
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName, serverSelectionTimeoutMS: 5000 });
  try {
    await Draft.init();
    const user = new mongoose.Types.ObjectId().toString();
    const otherUser = new mongoose.Types.ObjectId().toString();
    const problem = await Problem.create({ title: 'Test problem', description: 'Test statement', userId: user });
    const problemId = String(problem._id);
    const codes = { cpp: 'int main() {}', py: 'print(1)', java: 'class Main {}' };
    for (const [language, code] of Object.entries(codes)) {
      const result = await call(saveCode, user, { problemId, language, code });
      assert.equal(result.status, 200);
      assert.equal(result.data.language, language);
    }
    assert.equal(await Draft.countDocuments({ userId: user, problemId }), 3);
    for (const [language, code] of Object.entries(codes)) {
      assert.deepEqual((await call(loadCode, user, { problemId, language })).data, { language, code });
    }
    assert.equal((await call(loadCode, otherUser, { problemId, language: 'py' })).data.code, null);
    await call(saveCode, user, { problemId, language: 'py', code: '' });
    assert.equal((await call(loadCode, user, { problemId, language: 'py' })).data.code, '');
    assert.equal((await call(loadCode, user, { problemId, language: 'cpp' })).data.code, codes.cpp);
    assert.equal(await Draft.countDocuments({ userId: user, problemId }), 3);
  } finally {
    try {
      // Only remove the randomly named database created for this test.
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  }
});
