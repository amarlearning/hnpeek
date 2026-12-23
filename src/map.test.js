import { test } from 'node:test';
import assert from 'node:assert/strict';
import { excerpt, layout, pieces, rings, shareLines } from './map.js';

test('excerpt ends on a sentence and never loses the marked words', () => {
  const text = `${'One two three four. '.repeat(20)}Here is the point. ${'And on it goes. '.repeat(30)}`.trim();
  assert.equal(excerpt('Short.'), 'Short.');
  assert.match(excerpt(text), /\. …$/);
  assert.ok(excerpt(text, ['Here is the point.'], 100).includes('Here is the point.'));
});

test('pieces marks the words and keeps every letter', () => {
  assert.deepEqual(pieces('a b c d', ['b', 'd']), [['a ', false], ['b', true], [' c ', false], ['d', true]]);
});

test('shareLines always fills the card', () => {
  assert.deepEqual(shareLines([20, 20], 11), [6, 5]);
  assert.deepEqual(shareLines([2, 20], 11), [2, 9]);
  assert.deepEqual(shareLines([20, 2], 11), [9, 2]);
});

test('layout fits every conversation without overlap, small or huge', () => {
  for (const [rest, W, H, big] of [[[1], 700, 460, true], [Array(500).fill(1).concat(Array(60).fill(3)), 300, 236, false], [Array(500).fill(1), 700, 460, true]]) {
    const named = [{ i: 0, n: 200, w: big ? 180 : 0 }, { i: 1, n: 40, w: big ? 160 : 0 }];
    const m = layout({ named, rest, W, H, big });
    assert.equal(m.clusters.length, rest.length + 2);
    assert.ok(m.height <= H && m.clusters.every((b) => Math.abs(b.x) + b.r <= W / 2 + 0.01));
    m.clusters.forEach((a, i) => m.clusters.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 0.01)));
  }
});

test('rings draws one dot per comment', () => {
  for (const n of [1, 3, 47]) assert.equal(rings({ x: 0, y: 0, n }, 5).join('').match(/h0/g).length, n);
});
