import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconFor } from '../src/logic/categories.ts';

test('a fitting icon for common names, and none for the rest', () => {
  assert.deepEqual(['Gym', 'My health', 'Groceries', 'Backend', 'Maths'].map(iconFor), ['dumbbell', 'heart', 'bag', 'server', 'calc']);
  assert.equal(iconFor('DSA'), undefined);
  assert.equal(iconFor('Network'), undefined); // not "work"
});
