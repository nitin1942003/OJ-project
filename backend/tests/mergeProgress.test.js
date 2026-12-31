import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeProgress } from '../utils/mergeProgress.js';

test('a legacy acceptance survives a newer failed submission', () => {
  assert.deepEqual(mergeProgress(
    [{ problemId: 'one', verdict: 'WA', passed: 0, total: 2 }],
    [{ problemId: 'one', status: 'P', testCasesPassed: 2, totalTestCases: 2 }]
  ), [{ problemId: 'one', status: 'P', testCasesPassed: 2, totalTestCases: 2 }]);
});

test('uses the latest accepted submission, or the latest attempt if none passed', () => {
  const result = mergeProgress([
    { problemId: 'one', verdict: 'WA', passed: 0, total: 2 },
    { problemId: 'two', verdict: 'RE', passed: 1, total: 3 },
    { problemId: 'one', verdict: 'AC', passed: 2, total: 2 },
    { problemId: 'two', verdict: 'WA', passed: 0, total: 3 },
  ]);
  assert.equal(result.find((item) => item.problemId === 'one').status, 'P');
  assert.equal(result.find((item) => item.problemId === 'two').testCasesPassed, 1);
});
