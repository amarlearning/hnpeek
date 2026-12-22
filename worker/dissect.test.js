import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readThread, toText, verify } from './dissect.js';
import { pageMeta } from './index.js';

const story = { children: [
  { id: 1, author: 'ann', text: 'It&#x27;s a business move, not security.<p>Decompiling gets most of it back.', children: [
    { id: 2, author: 'bob', text: 'Open code is the <i>safer</i> code, honestly.', children: [] },
  ] },
  { id: 3, author: 'cy', text: 'What happens to the existing open versions?', children: [] },
  { id: 4, author: null, text: null, children: [] }, // deleted
] };

test('toText decodes HN html', () => {
  assert.equal(toText('a &amp; b<p>c &#x2F; <a href="x">d</a>'), 'a & b\n\nc / d');
});

test('readThread flattens comments with reply counts', () => {
  const { comments, text } = readThread(story);
  assert.deepEqual([...comments.keys()], [1, 2, 3]);
  assert.equal(comments.get(1).replies, 1);
  assert.match(text, /<c id="2" by="bob" depth="1" replies="0">/);
});

test('verify keeps slides whose quotes are real, drops the rest', () => {
  const { comments } = readThread(story);
  const out = verify([
    { kind: 'Claims to check', title: 'Calm', body: 'Fine.', quotes: [{ comment_id: 1, text: 'It’s a business move, not security.' }] },
    { kind: 'Best counterargument', title: 'Open is safer', body: 'x', quotes: [{ comment_id: 2, text: 'Open code is the safer code' }] },
    { kind: 'Where they disagree', title: 'Made up', body: 'x', quotes: [{ comment_id: 2, text: 'I wrote the compiler myself' }] }, // in no comment
    { kind: 'Main arguments', title: 'Half real', body: 'x', quotes: [{ comment_id: 1, text: 'Decompiling gets most of it back.' }, { comment_id: 1, text: 'Everyone agrees it was fine' }] },
    { kind: 'What it’s about', title: 'Wrong id', body: 'x', quotes: [{ comment_id: 99, text: 'Open code is the safer code' }] }, // re-credited to bob
    { kind: 'Open questions', title: 'Open questions', body: 'x', quotes: [{ comment_id: 1, text: 'Decompiling gets most of it back.' }] }, // has a reply
    { kind: 'Open questions', title: 'Open questions', body: 'x', quotes: [{ comment_id: 3, text: 'What happens to the existing open versions?' }] },
    { kind: 'Made up kind', title: 'x', body: 'x', quotes: [{ comment_id: 3, text: 'What happens to the existing open versions?' }] },
  ], comments);
  assert.deepEqual(out.map((s) => s.kind), ['What it’s about', 'Main arguments', 'Best counterargument', 'Claims to check', 'Open questions']); // slot order
  assert.deepEqual(out[1].sources.map((x) => x.quote), ['Decompiling gets most of it back.']); // made-up quote dropped
  assert.equal(out[2].by, 'bob');
  assert.equal(out[0].sources[0].id, 2); // the comment that actually holds the quote
  assert.equal(out[3].by, undefined);
  assert.deepEqual(out[4].sources, [{ id: 3, by: 'cy', quote: 'What happens to the existing open versions?' }]);
});

test('pageMeta builds per-route title, description, and canonical url', () => {
  assert.equal(pageMeta('/about').title, 'About · HNPeek');
  assert.equal(pageMeta('/dissected').title, 'Dissected · HNPeek');
  assert.equal(pageMeta('/dissected').url, 'https://hnpeek.com/dissected');
  assert.equal(pageMeta('/rewind/gems').url, 'https://hnpeek.com/rewind/gems');
  assert.deepEqual(pageMeta('/item/42', { id: 42, title: 'SQLite', score: 1, descendants: 1 }), {
    title: 'SQLite · HNPeek',
    description: '1 point · 1 comment on Hacker News — read the discussion on HNPeek.',
    url: 'https://hnpeek.com/item/42',
  });
  assert.deepEqual(pageMeta('/item/42', { id: 42, deleted: true }), { url: 'https://hnpeek.com/item/42' });
  assert.deepEqual(pageMeta('/dissected/42', { id: 42, title: 'SQLite', slides: [{ body: 'Two sides split on fsync.' }] }), {
    title: 'Dissected: SQLite · HNPeek',
    description: 'Two sides split on fsync.',
    url: 'https://hnpeek.com/dissected/42',
  });
  assert.deepEqual(pageMeta('/dissected/42', { id: 42, title: 'SQLite', slides: [{ body: 'Two sides split on fsync.' }] }, true), {
    title: 'Dissected: SQLite · HNPeek',
    description: 'Two sides split on fsync.',
    url: 'https://hnpeek.com/dissected/42',
    image: 'https://hnpeek.com/og/dissected/42.png',
  });
  assert.equal(pageMeta('/'), null);
});
