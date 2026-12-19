import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon, merge } from '../src/cloud/merge.ts';

const R = (...items) => new Map(items.map((item, pos) => [item.id, { item, pos }]));
const B = (...items) => Object.fromEntries(items.map((i) => [i.id, canon(i)]));
const a = { id: 'a', t: 1 };
const a2 = { id: 'a', t: 2 };
const a3 = { id: 'a', t: 3 };

test('first device uploads everything', () => {
  const m = merge([a], {}, R());
  assert.deepEqual(m.writes, [{ item: a, pos: 0 }]);
  assert.equal(m.changed, false);
  assert.deepEqual(m.base, {}); // not agreed until confirmed
});
test('a new, empty device downloads in the saved order and deletes nothing', () => {
  const x = { id: 'x' }, y = { id: 'y' };
  const m = merge([], {}, new Map([['y', { item: y, pos: 1 }], ['x', { item: x, pos: 0 }]]));
  assert.deepEqual(m.items, [x, y]);
  assert.equal(m.deletes.length + m.writes.length, 0);
});
test('two devices with different data keep both', () => {
  const z = { id: 'z' };
  const m = merge([z], {}, R(a));
  assert.deepEqual(m.items, [z, a]);
  assert.equal(m.writes[0].item, z);
});
test('remote edit arrives', () => assert.deepEqual(merge([a], B(a), R(a2)).items, [a2]));
test('local edit is sent', () => {
  const m = merge([a2], B(a), R(a));
  assert.equal(m.writes[0].item, a2);
  assert.equal(m.base.a, canon(a));
});
test('local delete is sent', () => assert.deepEqual(merge([], B(a), R(a)).deletes, ['a']));
test('remote delete arrives', () => {
  const m = merge([a], B(a), R());
  assert.deepEqual(m.items, []);
  assert.equal(m.writes.length, 0);
});
test('an edit beats a delete, on either side', () => {
  assert.equal(merge([a2], B(a), R()).writes[0].item, a2);
  const m = merge([], B(a), R(a2));
  assert.deepEqual(m.items, [a2]);
  assert.equal(m.deletes.length, 0);
});
test('both edited: this device wins, but a newer note wins anywhere', () => {
  assert.equal(merge([a2], B(a), R(a3)).writes[0].item, a2);
  const old = { id: 'n', updatedAt: 1 }, mine = { id: 'n', updatedAt: 2 }, theirs = { id: 'n', updatedAt: 3 };
  assert.deepEqual(merge([mine], B(old), R(theirs)).items, [theirs]);
});
test('default settings on a new phone do not overwrite the cloud', () => {
  const m = merge([{ id: 'main', goal: 120 }], {}, R({ id: 'main', goal: 240 }));
  assert.equal(m.items[0].goal, 240);
  assert.equal(m.writes.length, 0);
});
test('key order and undefined do not count as changes', () => {
  const m = merge([{ id: 'a', x: 1, y: undefined, z: 2 }], {}, R({ z: 2, x: 1, id: 'a' }));
  assert.equal(m.changed || m.writes.length > 0, false);
});
