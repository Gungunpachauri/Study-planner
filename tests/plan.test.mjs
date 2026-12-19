import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanDrafts, parsePlan } from '../src/logic/plan.ts';

const ctx = {
  today: '2026-12-19', // a Saturday
  subjects: [{ id: 'dsa', name: 'DSA' }, { id: 'ai', name: 'Gen AI' }, { id: 'ml', name: 'Machine Learning' }],
  topics: [
    { id: 'arr', subjectId: 'dsa', name: 'Arrays & Hashing' },
    { id: 'win', subjectId: 'dsa', name: 'Sliding Window' },
    { id: 'tree', subjectId: 'dsa', name: 'Trees' },
    { id: 'rag', subjectId: 'ai', name: 'Retrieval-augmented generation (RAG)' },
    { id: 'dec', subjectId: 'ml', name: 'Decision trees & ensembles' },
  ],
};
const p = (s) => parsePlan(s, ctx);
const brief = (s) => p(s).map((d) => [d.title, d.subjectId, d.topicId, d.kind, d.estimateMin, d.date]);

test('a normal sentence', () => {
  assert.deepEqual(brief('Today I need to solve 4 sliding window problems for 1 hour, read the RAG paper 45 min and revise trees'), [
    ['Solve 4 sliding window problems', 'dsa', 'win', 'practice', 60, '2026-12-19'],
    ['Read the RAG paper', 'ai', 'rag', 'learn', 45, '2026-12-19'],
    ['Revise trees', 'dsa', 'tree', 'revise', 20, '2026-12-19'],
  ]);
});
test('lengths', () => {
  const len = (s) => p(s)[0].estimateMin;
  assert.equal(len('arrays 1.5 hours'), 90);
  assert.equal(len('arrays 1h 30m'), 90);
  assert.equal(len('arrays for 1 hour and 15 minutes'), 75);
  assert.equal(len('arrays for half an hour'), 30);
  assert.deepEqual(brief('trees, 50 min'), [['Trees', 'dsa', 'tree', 'learn', 50, '2026-12-19']]);
});
test('days', () => {
  assert.deepEqual(p('tomorrow revise trees, read RAG').map((d) => d.date), ['2026-12-20', '2026-12-20']);
  assert.deepEqual(p('revise trees on monday, read RAG').map((d) => d.date), ['2026-12-21', '2026-12-19']);
  assert.equal(p('revise trees on monday')[0].title, 'Revise trees');
  assert.equal(p('learn kafka someday')[0].date, null);
});
test('lists and headings', () => {
  assert.deepEqual(p('1. trees\n2) RAG\n- call mom').map((d) => [d.title, d.subjectId]), [['Trees', 'dsa'], ['RAG', 'ai'], ['Call mom', null]]);
  assert.deepEqual(p('DSA: arrays 1h, solve 3 problems').map((d) => d.subjectId), ['dsa', 'dsa']);
});
test('the longest match wins, and joined names match', () => {
  assert.equal(p('decision trees')[0].topicId, 'dec');
  assert.equal(p('genai 2 hours')[0].subjectId, 'ai');
});
test('a bare subject keeps its spelling', () => assert.equal(p('dsa 2 hours')[0].title, 'DSA'));
test('empty text gives nothing', () => assert.deepEqual(p(' \n , '), []));
test('AI answers are checked', () => {
  const [a, b] = cleanDrafts(
    [
      { title: ' Trees ', subject: 'dsa', topic: 'Trees', kind: 'hack', minutes: 9999, date: '2020-01-01' },
      { title: 'X', subject: 'Nope', topic: 'Nope', kind: 'revise', minutes: 'abc', date: '2026-02-31' },
      { subject: 'DSA' },
    ],
    ctx,
  );
  assert.deepEqual([a.title, a.subjectId, a.topicId, a.kind, a.estimateMin, a.date], ['Trees', 'dsa', 'tree', 'learn', 480, ctx.today]);
  assert.deepEqual([b.subjectId, b.topicId, b.estimateMin, b.date], [null, null, 30, ctx.today]);
  assert.deepEqual(cleanDrafts({ nope: 1 }, ctx), []);
});
