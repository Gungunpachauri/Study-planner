import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cutOut, pictureKind, stickerFor } from '../src/lib/stickers.ts';

const bytes = (...parts) => new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

test('tells what a file really is, and whether it moves', () => {
  assert.deepEqual(pictureKind(bytes('GIF89a', [1, 0])), { type: 'image/gif', moving: true });
  assert.deepEqual(pictureKind(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0], [2])), { type: 'image/webp', moving: true });
  assert.deepEqual(pictureKind(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0], [16])), { type: 'image/webp', moving: false });
  assert.deepEqual(pictureKind(bytes([0x89], 'PNG....acTL')), { type: 'image/png', moving: true });
  assert.deepEqual(pictureKind(bytes([0x89], 'PNG....IDAT')), { type: 'image/png', moving: false });
  assert.deepEqual(pictureKind(bytes([0xff, 0xd8, 0xff])), { type: 'image/jpeg', moving: false });
  assert.equal(pictureKind(bytes('<svg onload=x>')), null);
  assert.equal(pictureKind(bytes()), null);
});

test('empty spots use the study buddy sticker', () => {
  assert.equal(stickerFor({ face: 'a', done: 'b' }, 'done'), 'b');
  assert.equal(stickerFor({ face: 'a' }, 'hello'), 'a');
  assert.equal(stickerFor(undefined, 'hello'), undefined);
});

/** '.' white, '#' black, ' ' see-through */
const picture = (rows) =>
  new Uint8ClampedArray(rows.flatMap((r) => [...r].flatMap((c) => (c === '.' ? [255, 255, 255, 255] : c === '#' ? [0, 0, 0, 255] : [0, 0, 0, 0]))));
const solid = (px) => Array.from({ length: px.length / 4 }, (_, i) => (px[i * 4 + 3] ? 1 : 0)).join('');

test('removes the white around a drawing but keeps the white inside it', () => {
  const px = picture(['......', '.###..', '.#.#..', '.###..', '......']);
  assert.deepEqual(cutOut(px, 6, 5), { x: 1, y: 1, w: 3, h: 3 });
  assert.equal(solid(px), '000000' + '011100' + '011100' + '011100' + '000000');
});

test('leaves see-through pictures alone, and notices empty ones', () => {
  assert.deepEqual(cutOut(picture(['    ', ' .. ', '    ']), 4, 3), { x: 1, y: 1, w: 2, h: 1 });
  assert.equal(cutOut(picture(['..', '..']), 2, 2), null);
});
