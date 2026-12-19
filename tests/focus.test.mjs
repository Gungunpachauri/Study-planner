import assert from 'node:assert/strict';
import { test } from 'node:test';
import { focusLength } from '../src/logic/plan.ts';

test('the timer runs for the minutes set on the task', () => {
  assert.equal(focusLength({ estimateMin: 60, focusMin: 0 }, 25), 60);
  assert.equal(focusLength({ estimateMin: 10, focusMin: 0 }, 25), 10);
  assert.equal(focusLength({ estimateMin: 60, focusMin: 20 }, 25), 40);
});
test('it uses the usual length when a task has no time left, or there is no task', () => {
  assert.equal(focusLength({ estimateMin: 30, focusMin: 30 }, 45), 45);
  assert.equal(focusLength({ estimateMin: 30, focusMin: 50 }, 25), 25);
  assert.equal(focusLength(undefined, 25), 25);
});
