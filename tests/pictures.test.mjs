import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hidePictures, isPictureId, picturesIn, showPictures } from '../src/lib/pictures.ts';

const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222';
const img = (id) => `<img data-picture="${id}" data-size="full" alt="Picture in note">`;

test('finds picture ids, and only real ones', () => {
  assert.deepEqual(picturesIn(`<p>x</p>${img(a)}<img src="https://x.y/z.png">${img(b)}`), [a, b]);
  assert.deepEqual(picturesIn(undefined), []);
  assert.equal(isPictureId('../x'), false);
});
test('the AI can move, drop or repeat pictures without losing any', () => {
  const h = hidePictures(`<p>one</p>${img(a)}<p>two</p>${img(b)}`);
  assert.equal(h.html.includes(a), false);
  assert.equal(showPictures(h.html, h.pictures), `<p>one</p>${img(a)}<p>two</p>${img(b)}`);
  assert.equal(showPictures('<p>short</p><p>[[picture 2]]</p>', h.pictures), `<p>short</p>${img(b)}${img(a)}`);
  assert.equal(showPictures('<p>[[picture 1]]</p><p>[[picture 1]]</p><p>[[picture 9]]</p>', h.pictures.slice(0, 1)), `${img(a)}<p>[[picture 9]]</p>`);
});
