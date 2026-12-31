import test from 'node:test';
import assert from 'node:assert/strict';
import Problem from '../models/problem.js';
import { getCatalogProblem, listCatalog } from '../controllers/catalog.js';

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.data = data; return this; },
  };
}

test('catalog returns problem information and public examples', async (t) => {
  t.mock.method(Problem, 'find', () => ({
    select() { return this; },
    async lean() { return [{ _id: 'one', title: 'Sum', difficulty: 'Easy', tags: [] }]; },
  }));
  t.mock.method(Problem, 'findById', () => ({
    select() { return this; },
    async lean() {
      return { _id: 'one', title: 'Sum', description: 'Add two numbers', difficulty: 'Easy', tags: [],
        testCases: [
          { isSample: true, title: 'Example', input: '1 2', expectedOutput: '3' },
          { isSample: false, input: '4 5', expectedOutput: '9' },
        ] };
    },
  }));
  const list = response();
  await listCatalog({}, list);
  assert.equal(list.data.length, 1);
  const detail = response();
  await getCatalogProblem({ params: { id: 'one' } }, detail);
  assert.deepEqual(detail.data.samples, [{ title: 'Example', input: '1 2', expectedOutput: '3' }]);
  assert.equal(detail.data.testCases, undefined);
});

test('catalog reports a missing problem', async (t) => {
  t.mock.method(Problem, 'findById', () => ({
    select() { return this; },
    async lean() { return null; },
  }));
  const res = response();
  await getCatalogProblem({ params: { id: 'missing' } }, res);
  assert.equal(res.statusCode, 404);
});
