// Run with `npm test` (Node's built-in runner, no dependencies).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitName, firstLine, coverOf, searchUrl, rankHits, isSearch, searchFromQuery, searchToQuery, feedFromQuery, BLANK, change, withPick, PICKS, ago, cached, item, tree, feedIds, newCount, buildOf, getJSON, PALETTE, siteColor, hasTeardown, nextArgument, clean, size, sortComments, topComments, valid, sharedFrom, samePage, findThread, readList, editList, hnLink } from './hn.js';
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

test('newCount looks at the top n only and ignores reordering', () => {
  assert.equal(newCount([2, 1, 9], [1, 2, 3], 2), 0);
  assert.equal(newCount([9, 8, 7], [1, 2, 3], 2), 2);
  assert.equal(newCount([], [1], 2), 0);
});

test('buildOf names the main files, in any order, and nothing else', () => {
  const a = '<script type="module" src="/assets/index-Dw-5_p.js"></script><link href="/assets/index-Cr8.css">';
  assert.equal(buildOf(a), '/assets/index-Cr8.css /assets/index-Dw-5_p.js');
  assert.equal(buildOf('<link href="/assets/index-Cr8.css"><link href="/assets/About-x1.js">' + a), buildOf(a));
  assert.equal(buildOf('<script src="/src/main.jsx"></script>'), '');
});

test('where a thread leads next', async () => {
  const real = globalThis.fetch;
  const asked = [];
  const stories = { 11: { id: 11, url: 'https://hidden.com/a' }, 12: { id: 12, dead: true }, 13: { id: 13, url: 'https://ok.com' } };
  const hit = (id, n) => ({ objectID: String(id), title: 'x', url: '', points: 1, num_comments: n });
  globalThis.fetch = async (u) => {
    asked.push(u);
    const body = u.includes('/api/dissected/') ? { item: { map: u.endsWith('1?v=2') ? { parts: [] } : null } }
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
    assert.equal(await hasTeardown({ id: big + 1, descendants: 100 }), false); // no map
    asked.length = 0;
    assert.equal(await hasTeardown({ id: big, descendants: 99 }), false);
    assert.equal(await hasTeardown({ id: FIRST_ID - 1, descendants: 900 }), false);
    assert.deepEqual(asked, []); // threads that can't have one never reach the server
  } finally { globalThis.fetch = real; }
});

// Node has no DOMParser. This one is just enough for well-formed test HTML; what's under test is what clean() lets through.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#x2F': '/' };
const text = (t) => t.replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? m);
class TinyParser {
  parseFromString(html) {
    const node = (nodeName, attrs = {}) => ({
      nodeType: 1, nodeName, childNodes: [], getAttribute: (k) => attrs[k] ?? null,
      get textContent() { return this.childNodes.map((c) => c.textContent).join(''); },
    });
    const body = node('BODY'), open = [body];
    for (const [, close, tag, attrs, words] of html.matchAll(/<(\/?)(\w+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/g)) {
      if (words !== undefined) { open.at(-1).childNodes.push({ nodeType: 3, nodeName: '#text', textContent: text(words) }); continue; }
      const name = tag.toUpperCase();
      if (close || (name === 'P' && open.at(-1).nodeName === 'P')) open.pop(); // HN never closes its <p>
      if (close) continue;
      const el = node(name, Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, text(v)])));
      open.at(-1).childNodes.push(el);
      if (name !== 'IMG') open.push(el);
    }
    return { body };
  }
}
const cleaned = (html) => {
  globalThis.DOMParser = TinyParser;
  try { return clean(html); } finally { delete globalThis.DOMParser; }
};

test('clean lets no script, handler, image or unsafe link through', () => {
  const bad = [
    '<script>alert(1)</script>', '<img src="x" onerror="alert(1)">', '<iframe src="https://evil.example"></iframe>', '<svg onload="alert(1)"></svg>',
    '<p onclick="alert(1)">hi</p>', '<i style="position:fixed">hi</i>', '<a href="javascript:alert(1)">x</a>', '<a href="data:text/html,hi">x</a>',
    '<a href=" javascript:alert(1)">https://looks.fine</a>', '<a href="https://ok.example" onmouseover="alert(1)">x</a>',
  ];
  for (const html of bad) {
    const out = cleaned(html);
    assert.doesNotMatch(out, /<(?!\/?(p|i|pre|code|a|blockquote)\b)/, html);
    assert.doesNotMatch(out, /\son\w+=|style=|href="(?!https?:)/i, html);
  }
  assert.equal(cleaned('&lt;script&gt;alert(1)&lt;/script&gt;'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'); // typed out, stays text
  assert.match(cleaned('<a href="https://a.example/?q=&quot;onclick=&quot;x">x</a>'), /href="https:\/\/a\.example\/\?q=&quot;onclick=&quot;x"/); // can't break out of the link
  assert.equal(cleaned(null), '');
});

test('clean keeps what HN comments are made of', () => {
  assert.equal(cleaned('One<p>two <i>three</i><p><pre><code>a &lt; b</code></pre>'), '<p>One</p><p>two <i>three</i></p><p><pre><code>a &lt; b</code></pre></p>');
  assert.equal(cleaned('&gt; quoted<p>reply'), '<blockquote class="q">quoted</blockquote><p>reply</p>');
  assert.equal(cleaned('hi<p>&gt;later quote'), '<p>hi</p><blockquote class="q">later quote</blockquote>');
  assert.equal(cleaned('<a href="https://a.example/x" rel="nofollow">here</a>'), '<p><a href="https://a.example/x" target="_blank" rel="noopener nofollow">here</a></p>');
  const long = `https://www.a.example/${'x'.repeat(60)}`;
  const chip = cleaned(`<a href="${long}">${long.slice(0, 40)}...</a>`);
  assert.ok(chip.includes(`href="${long}"`)); // shortened to read, whole to click
  assert.match(chip, /class="url-chip".*>↗ a\.example\/x+…<\/a>/);
});

test('sortComments: HN order, biggest conversation, newest; empty and deleted ones drop out', () => {
  const c = (id, at, children = []) => ({ id, author: 'a', text: 't', created_at_i: at, children });
  const t = { children: [c(1, 10), c(2, 30, [c(5, 31)]), { id: 9, author: null, text: null, children: [c(6, 1)] }, c(3, 20, [c(7, 21, [c(8, 22)])]), c(4, 40)] };
  const ids = (how, kids = [3, 1, 2]) => sortComments(t, { kids }, how).map((n) => n.id);
  assert.deepEqual(ids('top'), [3, 1, 2, 4]); // 4 isn't ranked yet: last
  assert.deepEqual(ids('discussed'), [3, 2, 1, 4]);
  assert.deepEqual(ids('new'), [4, 2, 3, 1]);
  assert.deepEqual(sortComments(t, {}, 'top').map((n) => n.id), [1, 2, 3, 4]); // no ranking known: as they came
  assert.deepEqual(t.children.map((n) => n.id), [1, 2, 9, 3, 4]); // the tree itself is left alone
  assert.equal(size(t.children[3]), 2);
  assert.ok(!valid({ author: 'a', text: '' }) && !valid(null));
});

test('topComments keeps HN order, looks at four and skips the dead', async (t) => {
  const rows = { 7001: { id: 7001, text: 'a' }, 7002: { id: 7002, deleted: true }, 7003: { id: 7003, text: 'c', dead: true }, 7004: { id: 7004, text: 'd' }, 7005: { id: 7005, text: 'e' } };
  t.mock.method(globalThis, 'fetch', async (u) => Response.json(rows[u.match(/(\d+)\.json/)[1]]));
  assert.deepEqual((await topComments({ id: 1, kids: [7004, 7002, 7003, 7001, 7005] })).map((x) => x.id), [7004, 7001]);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  assert.deepEqual(await topComments({ id: 1, kids: [7999] }), []);
});

test('getJSON uses an answer index.html already asked for, once', async (t) => {
  t.after(() => { delete globalThis.early; });
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => 'network' }));
  globalThis.early = { a: Promise.resolve('early') };
  assert.equal(await getJSON('a'), 'early');
  assert.equal(await getJSON('a'), 'network');
  assert.equal(await getJSON('b'), 'network');
});

test('shared links lead to their thread', async () => {
  const q = (o) => `?${new URLSearchParams(o)}`;
  assert.equal(sharedFrom(q({ url: 'https://news.ycombinator.com/item?id=8863' })).id, 8863);
  assert.equal(sharedFrom(q({ text: 'My YC app https://news.ycombinator.com/item?p=2&id=8863' })).id, 8863); // Android puts links in text
  assert.equal(sharedFrom(q({ url: 'https://hnpeek.com/item/8863#c1' })).id, 8863);
  assert.equal(sharedFrom(q({ url: 'web+hn://8863' })).id, 8863);
  assert.deepEqual(sharedFrom(q({ title: 'A post', text: 'https://example.com/a?b=1' })), { id: 0, url: 'https://example.com/a?b=1', title: 'A post' });
  assert.deepEqual(sharedFrom(q({ url: 'javascript:alert(1)' })), { id: 0, url: '', title: '' });
  assert.equal(samePage('http://www.example.com/a/?utm_source=x#y'), samePage('https://example.com/a'));
  assert.notEqual(samePage('https://example.com/a?id=1'), samePage('https://example.com/a?id=2'));
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => ({ ok: true, json: async () => (String(u).includes('/search?') ? { hits: [
    { objectID: '1', url: 'https://example.com/a', num_comments: 2 }, { objectID: '2', url: 'http://www.example.com/a/', num_comments: 90 }, { objectID: '3', url: 'https://example.com/a/b', num_comments: 500 }] }
    : String(u).includes('/items/') ? { story_id: 77 } : { id: 78, type: 'comment' }) });
  try {
    assert.deepEqual(await findThread({ url: 'https://example.com/a?utm_medium=y' }), { id: 2 }); // most discussed post of that very page
    assert.equal(await findThread({ url: 'https://example.com/zzz' }), null);
    assert.deepEqual(await findThread({ id: 78 }), { id: 77, focus: 78 });
  } finally { globalThis.fetch = real; }
});

test('a list changed in another tab keeps those changes', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: { saved: '[1]' }, configurable: true, writable: true });
  try {
    localStorage.saved = '[2,1]'; // the other tab saved 2
    assert.deepEqual(editList('saved', (v) => [3, ...v]), [3, 2, 1]);
    assert.deepEqual(readList('saved'), [3, 2, 1]);
    localStorage.saved = 'broken';
    assert.deepEqual(readList('saved'), []);
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

test('hnLink finds the thread or comment behind a link', () => {
  assert.equal(hnLink('https://news.ycombinator.com/item?id=8863'), 8863);
  assert.equal(hnLink('http://news.ycombinator.com/item?id=8863#9224'), 9224);
  assert.equal(hnLink('https://hnpeek.com/item/8863#c9224'), 9224);
  assert.equal(hnLink('https://news.ycombinator.com/user?id=dhouston'), 0);
  assert.equal(hnLink('https://news.ycombinator.com/item?id=abc'), 0);
  assert.equal(hnLink('https://web.archive.org/web/2010/https://news.ycombinator.com/item?id=8863'), 0);
  assert.equal(hnLink('https://example.com/item?id=5'), 0);
  assert.equal(hnLink('not a link'), 0);
});

test('links that leave are counted by kind, never by address', async () => {
  const { leaving } = await import('./track.js');
  assert.equal(leaving('https://x.com/intent/tweet?text=a', null, true), 'Shared on X');
  assert.equal(leaving('https://x.com/a/status/1', null, true), 'Article opened');
  assert.equal(leaving('https://a.com/', true, true), 'Comment link opened');
  assert.equal(leaving('https://news.ycombinator.com/item?id=1', null, true), 'Opened on HN');
  assert.equal(leaving('https://github.com/sponsors/a', null, null), 'Other link opened');
  assert.equal(leaving('https://github.com/amarlearning/hnpeek', null, null), 'Code opened');
  assert.equal(leaving('mailto:a@b.c', null, null), undefined);
});

test('read depth counts from where the reader started, each step once', async () => {
  const { passed } = await import('./track.js');
  assert.deepEqual(passed(0, 4, 0), []);
  assert.deepEqual(passed(0, 16, 0), [5, 15]);
  assert.deepEqual(passed(0, 31, 16), [30]);
  assert.deepEqual(passed(40, 46, 0), [5]);
});
