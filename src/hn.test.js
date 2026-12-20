// Run with `npm test` (Node's built-in runner, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitName, firstLine, coverOf } from './hn.js';

test('splitName', () => {
  assert.deepEqual(splitName('Supergif – Rethinking GIF compression'), ['Supergif', 'Rethinking GIF compression']);
  assert.deepEqual(splitName('A web browser for going down rabbit holes'), ['A web browser', 'for going down rabbit holes']);
  assert.deepEqual(splitName('Tiny'), ['Tiny', '']);
});

test('firstLine', () => {
  assert.equal(firstLine('Is anyone else seeing this? More text.'), 'Is anyone else seeing this?');
  assert.equal(firstLine('x'.repeat(200)).length, 140);
});

test('coverOf picks a template', () => {
  assert.equal(coverOf({ title: 'Show HN: Supergif – GIFs', url: 'https://supergif.dev' }).kind, 'launch');
  assert.equal(coverOf({ title: 'Ask HN: Why?', text: 'Because.' }).kind, 'question');
  assert.deepEqual(coverOf({ title: 'x', url: 'https://github.com/LEXUGE/robotic' }), { kind: 'repo', host: 'github.com', owner: 'LEXUGE', repo: 'robotic' });
  assert.equal(coverOf({ title: 'x', url: 'https://github.com/LEXUGE' }).kind, 'domain');
  assert.equal(coverOf({ title: 'x', url: 'https://www.example.com/a/b?q=1' }).path, '/a/b');
});

import { needsRedo } from './dissected.js';
test('needsRedo: 1.5x and +100 comments, at most once', () => {
  assert.equal(needsRedo(300, { comments: 200, regen: 0 }), true);
  assert.equal(needsRedo(290, { comments: 200, regen: 0 }), false); // under 1.5x
  assert.equal(needsRedo(120, { comments: 60, regen: 0 }), false);  // 2x but only +60
  assert.equal(needsRedo(900, { comments: 200, regen: 1 }), false); // already redone once
});
