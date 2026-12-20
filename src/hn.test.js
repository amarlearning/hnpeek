// Run with `npm test` (Node's built-in runner, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitName, firstLine, coverOf, searchUrl, rankHits, isSearch, BLANK, ago } from './hn.js';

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


test('searchUrl sends filters to Algolia', () => {
  const u = new URL(searchUrl({ ...BLANK, q: 'rust', days: 7, points: 100, sort: 'new' }, 'askstories', 1e12));
  assert.equal(u.pathname, '/api/v1/search_by_date');
  assert.equal(u.searchParams.get('tags'), 'ask_hn');
  assert.equal(u.searchParams.get('restrictSearchableAttributes'), 'title');
  assert.equal(u.searchParams.get('numericFilters'), `points>=100,created_at_i>${1e9 - 7 * 86400}`);
  const s = new URL(searchUrl({ ...BLANK, q: 'rust', site: 'https://www.GitHub.com/x' }, 'topstories'));
  assert.equal(s.searchParams.get('query'), 'github.com');
  assert.equal(s.searchParams.get('restrictSearchableAttributes'), 'url');
});

test('rankHits matches the site and sorts', () => {
  const hits = [
    { objectID: '1', title: 'Rust thing', url: 'https://github.com/a/b', points: 5, num_comments: 90 },
    { objectID: '2', title: 'Go thing', url: 'https://gist.github.com/x', points: 50, num_comments: 1 },
    { objectID: '3', title: 'Rust mention', url: 'https://example.com/github.com', points: 99, num_comments: 9 },
  ];
  assert.deepEqual(rankHits(hits, { ...BLANK, site: 'github.com', q: 'rust' }), [1]);
  assert.deepEqual(rankHits(hits, { ...BLANK, site: 'github.com', sort: 'top' }), [2, 1]);
  assert.deepEqual(rankHits(hits, { ...BLANK, sort: 'discussed' }), [1, 3, 2]);
  assert.equal(isSearch(BLANK), false);
  assert.equal(isSearch({ ...BLANK, points: 100 }), true);
});

test('ago shortens old ages to months and years', () => {
  const now = 2_000_000_000, day = 86400;
  assert.equal(ago(now - 30 * 60, now), '30m');
  assert.equal(ago(now - 5 * 3600, now), '5h');
  assert.equal(ago(now - 12 * day, now), '12d');
  assert.equal(ago(now - 120 * day, now), '3mo');
  assert.equal(ago(now - 5386 * day, now), '14y');
});
