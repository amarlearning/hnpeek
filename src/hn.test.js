// Run with `npm test` (Node's built-in runner, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitName, firstLine, coverOf, searchUrl, rankHits, isSearch, searchFromQuery, searchToQuery, feedFromQuery, BLANK, change, withPick, PICKS, ago, cached, item, tree, feedIds, hitToPost, hasNew, buildOf, PALETTE, siteColor, hasTeardown, nextArgument } from './hn.js';
import { FIRST_ID } from './dissected.js';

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
  assert.equal(s.searchParams.get('query'), 'github.com rust');
  assert.equal(s.searchParams.get('restrictSearchableAttributes'), 'title,url');
  assert.equal(new URL(searchUrl({ ...BLANK, site: 'github.com' }, 'topstories')).searchParams.get('restrictSearchableAttributes'), 'url');
});

test('rankHits matches the site and sorts', () => {
  const hits = [
    { objectID: '1', title: 'Rust thing', url: 'https://github.com/a/b', points: 5, num_comments: 90 },
    { objectID: '2', title: 'Go thing', url: 'https://gist.github.com/x', points: 50, num_comments: 1 },
    { objectID: '3', title: 'Rust mention', url: 'https://example.com/github.com', points: 99, num_comments: 9 },
  ];
  assert.deepEqual(rankHits(hits, { ...BLANK, site: 'github.com', q: 'rust' }), [1]);
  assert.deepEqual(rankHits(hits, { ...BLANK, site: 'github.com', sort: 'top' }), [2, 1]);
  assert.deepEqual(rankHits(hits, { ...BLANK, site: 'github', sort: 'top' }), [2, 1]);
  const posts = ['https://x.com/a/status/1', 'https://twitter.com/b/status/2', 'https://blog.x.company/c'].map((url, i) => ({ objectID: `${i + 1}`, title: 'Rust is a fast compiler', url }));
  assert.deepEqual(rankHits(posts, { ...BLANK, site: 'x.com', q: 'rust compiler' }), [1, 2]);
  assert.deepEqual(rankHits(posts, { ...BLANK, site: 'twitter.com' }), [1, 2]);
  assert.deepEqual(rankHits(hits, { ...BLANK, sort: 'discussed' }), [1, 3, 2]);
  assert.equal(isSearch(BLANK), false);
  assert.equal(isSearch({ ...BLANK, points: 100 }), true);
});

test('searchFromQuery and searchToQuery round-trip valid search params', () => {
  const f = { q: 'rust', days: 7, points: 100, comments: 50, sort: 'top', site: 'github.com', pick: '' };
  const qs = searchToQuery(f);
  assert.equal(qs, '?q=rust&days=7&points=100&comments=50&sort=top&site=github.com');
  assert.deepEqual(searchFromQuery(qs), f);
  assert.equal(searchToQuery(BLANK), '');
  assert.deepEqual(searchFromQuery('?days=999&points=12&sort=bogus&q=hi'), { ...BLANK, q: 'hi' });
});

test('a search shows the newest first until another sort is picked', () => {
  const path = (f) => new URL(searchUrl({ ...BLANK, ...f }, 'topstories')).pathname;
  assert.equal(path({ q: 'starship' }), '/api/v1/search_by_date');
  assert.equal(path({ site: 'github.com' }), '/api/v1/search_by_date');
  assert.equal(path({ q: 'starship', sort: 'best' }), '/api/v1/search');
  assert.equal(path({ points: 100 }), '/api/v1/search'); // filters without words keep the big stories first
  assert.equal(searchToQuery({ ...BLANK, q: 'starship', sort: 'best' }), '?q=starship&sort=best');
  assert.equal(isSearch({ ...BLANK, sort: 'best' }), false);
});

test('picks keep their extra rule in the search and in the link', () => {
  const gems = withPick('gems'), args = withPick('arguments');
  const u = new URL(searchUrl(gems, 'topstories', 1e12));
  assert.equal(u.searchParams.get('numericFilters'), `points>=50,created_at_i>${1e9 - 7 * 86400},num_comments<=20,created_at_i<${1e9 - 86400}`);
  const hits = [{ objectID: '1', points: 900, num_comments: 300 }, { objectID: '2', points: 200, num_comments: 210 }, { objectID: '3', points: 100, num_comments: 400 }];
  assert.deepEqual(rankHits(hits, args), [3, 2]);
  assert.equal(searchToQuery(args), '?pick=arguments');
  for (const { key } of PICKS) {
    assert.deepEqual(searchFromQuery(searchToQuery(withPick(key))), withPick(key));
    const more = { ...withPick(key), q: 'rust', sort: 'best', site: 'github.com' };
    assert.deepEqual(searchFromQuery(searchToQuery(more)), more);
  }
  assert.deepEqual(searchFromQuery('?pick=nope'), BLANK);
});

test('search links name their feed, and plain feeds stay clean', () => {
  const f = { ...BLANK, q: 'kubernetes' };
  assert.equal(searchToQuery(f, 'askstories'), '?q=kubernetes&in=ask');
  assert.equal(searchToQuery(f, 'topstories'), '?q=kubernetes');
  assert.equal(searchToQuery(BLANK, 'askstories'), '');
  for (const k of ['topstories', 'newstories', 'showstories', 'askstories']) assert.equal(feedFromQuery(searchToQuery(f, k)), k);
  assert.equal(feedFromQuery('?q=x&in=nope'), 'topstories');
});

test('change: filtering the plain feed means the past week, and editing a pick lets go of its rule', () => {
  assert.equal(change(BLANK, { points: 100 }).days, 7);
  assert.equal(change(BLANK, { sort: 'new' }).days, 7);
  assert.equal(change(BLANK, { q: 'rust' }).days, 0);
  assert.equal(change(BLANK, { site: 'github.com' }).days, 0);
  assert.equal(change({ ...BLANK, q: 'rust' }, { points: 100 }).days, 0);
  assert.equal(change({ ...BLANK, days: 7, points: 100 }, { days: 0 }).days, 0);
  assert.equal(change(BLANK, { days: 0 }).sort, 'top');
  assert.equal(change(withPick('gems'), { sort: 'new' }).pick, 'gems');
  assert.equal(change(withPick('gems'), { points: 100 }).pick, '');
});

test('ago shortens old ages to months and years', () => {
  const now = 2_000_000_000, day = 86400;
  assert.equal(ago(now - 30 * 60, now), '30m');
  assert.equal(ago(now - 5 * 3600, now), '5h');
  assert.equal(ago(now - 12 * day, now), '12d');
  assert.equal(ago(now - 120 * day, now), '3mo');
  assert.equal(ago(now - 5386 * day, now), '14y');
});

test('cached deduplicates in-flight calls, evicts on error, and enforces max/ttl', async () => {
  let calls = 0;
  let now = 1000;
  const origNow = Date.now;
  Date.now = () => now;
  try {
    const fn = cached(async (k) => {
      calls++;
      if (k === 'fail' && calls === 1) throw new Error('boom');
      return `${k}:${calls}`;
    }, 2, 100);

    // Concurrent calls share one in-flight promise
    const [a1, a2] = await Promise.all([fn('a'), fn('a')]);
    assert.equal(a1, 'a:1');
    assert.equal(a2, 'a:1');
    assert.equal(calls, 1);

    // Expired entry re-fetches
    now += 150;
    assert.equal(await fn('a'), 'a:2');
    assert.equal(calls, 2);

    // Max size (2) evicts oldest ('a') when 'b' and 'c' are added
    assert.equal(await fn('b'), 'b:3');
    assert.equal(await fn('c'), 'c:4');
    assert.equal(await fn('a'), 'a:5');
    assert.equal(calls, 5);

    // Rejected promise is evicted immediately so retry hits fn again
    calls = 0;
    await assert.rejects(() => fn('fail'), /boom/);
    assert.equal(await fn('fail'), 'fail:2');
    assert.equal(calls, 2);
  } finally {
    Date.now = origNow;
  }
});

test('item and tree cache responses with 60s and 45s TTLs', async () => {
  const origFetch = globalThis.fetch;
  let fetches = 0;
  let now = 10_000;
  const origNow = Date.now;
  Date.now = () => now;
  globalThis.fetch = async (url) => {
    fetches++;
    return { ok: true, json: async () => ({ url, fetches }) };
  };
  try {
    const i1 = await item(999001);
    const i2 = await item(999001);
    assert.equal(i1, i2);
    assert.equal(fetches, 1);

    now += 50_000; // still within 60s for item
    assert.equal(await item(999001), i1);
    assert.equal(fetches, 1);

    now += 15_000; // past 60s for item
    const i3 = await item(999001);
    assert.notEqual(i3, i1);
    assert.equal(fetches, 2);

    const t1 = await tree(999002);
    assert.equal(await tree(999002), t1);
    assert.equal(fetches, 3);

    now += 46_000; // past 45s for tree
    const t2 = await tree(999002);
    assert.notEqual(t2, t1);
    assert.equal(fetches, 4);

    const f1 = await feedIds('topstories');
    assert.equal(await feedIds('topstories'), f1);
    assert.equal(fetches, 5);

    now += 46_000; // past 45s for feedIds
    const f2 = await feedIds('topstories');
    assert.notEqual(f2, f1);
    assert.equal(fetches, 6);
  } finally {
    globalThis.fetch = origFetch;
    Date.now = origNow;
  }
});

test('every cover color is unique and keeps its text readable', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  assert.equal(new Set(PALETTE).size, PALETTE.length);
  for (const c of PALETTE) assert.ok((lum('#F2F1E8') + 0.05) / (lum(c) + 0.05) >= 4.5, c);
});

test('siteColor never repeats among neighbours and stays put', () => {
  const doms = Array.from({ length: 60 }, (_, i) => `site${i}.com`);
  const cs = doms.map(siteColor);
  cs.forEach((c, i) => assert.ok(!cs.slice(Math.max(0, i - 12), i).includes(c)));
  assert.deepEqual(doms.map(siteColor), cs);
});

test('hasNew looks at the top n only and ignores reordering', () => {
  assert.equal(hasNew([2, 1, 9], [1, 2, 3], 2), false);
  assert.equal(hasNew([9, 1, 2], [1, 2, 3], 2), true);
  assert.equal(hasNew([], [1], 2), false);
});

test('buildOf names the main files, in any order, and nothing else', () => {
  const a = '<script type="module" src="/assets/index-Dw-5_p.js"></script><link href="/assets/index-Cr8.css">';
  assert.equal(buildOf(a), '/assets/index-Cr8.css /assets/index-Dw-5_p.js');
  assert.equal(buildOf('<link href="/assets/index-Cr8.css"><link href="/assets/About-x1.js">' + a), buildOf(a));
  assert.equal(buildOf('<script src="/src/main.jsx"></script>'), '');
});

test('hitToPost maps Algolia front_page hit to story shape', () => {
  const { s } = hitToPost({
    objectID: '12345',
    title: 'Show HN: Fast',
    author: 'alice',
    points: 42,
    num_comments: 7,
    url: 'https://example.com',
    created_at_i: 1700000000,
    story_text: null,
    _tags: ['story', 'front_page'],
  });
  assert.deepEqual(s, {
    id: 12345,
    title: 'Show HN: Fast',
    by: 'alice',
    score: 42,
    descendants: 7,
    url: 'https://example.com',
    time: 1700000000,
    text: '',
    type: 'story',
  });
});

test('where a thread leads next', async () => {
  const real = globalThis.fetch;
  const asked = [];
  const stories = { 11: { id: 11, url: 'https://hidden.com/a' }, 12: { id: 12, dead: true }, 13: { id: 13, url: 'https://ok.com' } };
  const hit = (id, n) => ({ objectID: String(id), title: 'x', url: '', points: 1, num_comments: n });
  globalThis.fetch = async (u) => {
    asked.push(u);
    const body = u.includes('/api/dissected/') ? { item: { slides: u.endsWith('1') ? [{ kind: 'Open questions' }] : [] } }
      : u.includes('/item/') ? stories[u.match(/(\d+)\.json/)[1]]
      : { hits: [hit(13, 200), hit(9, 900), hit(10, 800), hit(11, 700), hit(12, 600)] };
    return { ok: true, json: async () => body };
  };
  try {
    // 9 is the open thread, 10 was read, 11 is from a hidden site, 12 is dead.
    assert.equal((await nextArgument(9, new Set([10]), ['hidden.com'])).id, 13);
    assert.equal(await nextArgument(9, new Set([10, 13]), ['hidden.com']), null);
    const big = FIRST_ID - (FIRST_ID % 10) + 11; // ends in 1
    assert.equal(await hasTeardown({ id: big, descendants: 100 }), true);
    assert.equal(await hasTeardown({ id: big + 1, descendants: 100 }), false); // an empty teardown
    asked.length = 0;
    assert.equal(await hasTeardown({ id: big, descendants: 99 }), false);
    assert.equal(await hasTeardown({ id: FIRST_ID - 1, descendants: 900 }), false);
    assert.deepEqual(asked, []); // threads that can't have one never reach the server
  } finally { globalThis.fetch = real; }
});
