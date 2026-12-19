import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// The app's imports have no file endings; Node needs them.
registerHooks({ resolve: (s, c, next) => next(/^\.\.?\/[\w/-]+$/.test(s) ? `${s}.ts` : s, c) });
const { cleanReply } = await import('../src/logic/buddy.ts');

const ctx = { today: '2026-12-19', subjects: [{ id: 'dsa', name: 'DSA' }], topics: [{ id: 'tree', subjectId: 'dsa', name: 'Trees' }] };

test('keeps what is complete and drops what is not', () => {
  const r = cleanReply(
    {
      reply: ' Hi ',
      note: { title: '', html: '<p>x</p>', topic: 'trees' },
      tasks: [{ title: 'Trees', subject: 'DSA', minutes: 20, kind: 'learn', steps: ['BFS', 3, ' '] }],
      quiz: [{ q: 'A?', options: ['1', '2'], answer: 1, why: 'b' }, { q: 'B?', options: ['1', '2'], answer: 5 }, { q: 'C?', options: ['1', ''], answer: 0 }],
      cards: [{ front: 'f', back: 'b' }, { front: 'f' }],
    },
    ctx,
  );
  assert.equal(r.text, 'Hi');
  assert.deepEqual([r.note.title, r.note.subjectId, r.note.topicId], ['Short note', 'dsa', 'tree']);
  assert.deepEqual(r.tasks[0].steps, [{ text: 'BFS', done: false }]);
  assert.equal(r.quiz.length, 1);
  assert.equal(r.cards.length, 1);
});
test('never breaks on nonsense', () => {
  for (const x of [null, 'hi', [], { note: 1, tasks: {}, quiz: [null], cards: 'x' }]) {
    const r = cleanReply(x, ctx);
    assert.ok(r.text);
    assert.deepEqual([r.note, r.tasks, r.quiz, r.cards], [undefined, undefined, undefined, undefined]);
  }
});
