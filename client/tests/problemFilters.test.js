import test from 'node:test';
import assert from 'node:assert/strict';
import { filterProblems } from '../src/utils/problemFilters.js';

const problems = [
  { title: 'Two Sum', tags: ['Arrays'], difficulty: 'Easy', status: 'P' },
  { title: 'Graph Paths', tags: ['Graphs'], difficulty: 'Hard', status: 'F' },
  { title: 'Addition' },
];

test('filters by title and tags without case sensitivity', () => {
  assert.deepEqual(filterProblems(problems, { query: '  ARRAYS ' }), [problems[0]]);
  assert.deepEqual(filterProblems(problems, { query: 'graph' }), [problems[1]]);
});

test('combines difficulty and progress filters, including legacy defaults', () => {
  assert.deepEqual(filterProblems(problems, { difficulty: 'Easy', status: 'accepted' }), [problems[0]]);
  assert.deepEqual(filterProblems(problems, { difficulty: 'Medium', status: 'unattempted' }), [problems[2]]);
  assert.deepEqual(filterProblems(problems, { status: 'attempted' }), [problems[1]]);
});
