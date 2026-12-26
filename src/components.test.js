// Smoke-renders every view and component through Vite + React SSR so missing imports
// or undefined JSX symbols (like an unimported AiBadge) fail `npm test` before deploy.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/browser.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const noop = () => {};
let vite;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
});
after(async () => {
  await vite?.close();
});

const load = (p) => vite.ssrLoadModule(p);
const SAMPLE_STORY = {
  id: 1,
  title: 'Show HN: HNPeek – Readable HN comments',
  by: 'alice',
  score: 120,
  descendants: 42,
  time: 1_700_000_000,
  url: 'https://hnpeek.com/demo',
  type: 'story',
};

test('Dissected renders with a heading and the AI badge', async () => {
  const { default: Dissected, DissectedItem } = await load('/src/components/Dissected.jsx');
  const html = renderToStaticMarkup(createElement(Dissected, { onOpen: noop }));
  assert.match(html, /<h1 class="dx-h1">Dissected/);
  const single = renderToStaticMarkup(createElement(DissectedItem, { id: 42, onOpen: noop, onBack: noop }));
  assert.match(single, /Dissected/);
  assert.match(single, /<span class="ai"[^>]*>AI<\/span>/);
  assert.match(single, /news\.ycombinator\.com\/item\?id=42/);
});

test('all core views and components render without throwing', async () => {
  const [
    { default: App },
    { default: About },
    { default: GetApp },
    { default: Settings },
    { default: Rewind },
    { default: Discussion },
    { default: Post, CompactPost },
    { default: Search },
    { default: InstallBar },
    { default: Cover, Thumb },
    { default: NotFound },
    { BLANK },
  ] = await Promise.all([
    load('/src/App.jsx'),
    load('/src/components/About.jsx'),
    load('/src/components/GetApp.jsx'),
    load('/src/components/Settings.jsx'),
    load('/src/components/Rewind.jsx'),
    load('/src/components/Discussion.jsx'),
    load('/src/components/Post.jsx'),
    load('/src/components/Search.jsx'),
    load('/src/components/InstallBar.jsx'),
    load('/src/components/Cover.jsx'),
    load('/src/components/NotFound.jsx'),
    load('/src/hn.js'),
  ]);

  const marks = { saved: false, onSave: noop, read: false, dot: false, onRead: noop };

  const appHtml = renderToStaticMarkup(createElement(App));
  assert.match(appHtml, /HNPeek/);
  assert.doesNotMatch(appHtml, /<footer class="foot">/); // hidden while initial feed is loading so it doesn't flash mid-screen
  const { pathname } = globalThis.location;
  for (const p of ['/dissected', '/dissected/']) { // the bare link opens the Dissected feed, not the 404 page
    globalThis.location.pathname = p;
    const html = renderToStaticMarkup(createElement(App));
    assert.match(html, /class="fp dx-pill" href="\/dissected" aria-current="true"/);
    assert.match(html, /<main class="panel" aria-live="polite">/);
  }
  globalThis.location.pathname = pathname;
  assert.match(renderToStaticMarkup(createElement(About, {})), /Finally readable/);
  const getAppHtml = renderToStaticMarkup(createElement(GetApp));
  assert.match(getAppHtml, /HNPeek for desktop and mobile/);
  assert.match(getAppHtml, /Chrome \/ Edge/);
  assert.match(getAppHtml, /iPhone &amp; iPad/);
  assert.match(appHtml, /href="\/install"/);
  assert.match(appHtml, /class="mm-pop" hidden/); // the menu's links are in the page while it's shut, for search engines
  assert.match(appHtml, /href="\/about"/);
  assert.match(renderToStaticMarkup(createElement(Settings, {
    start: 'last', setStart: noop, compact: true, setDensity: noop,
    themePref: 'system', setTheme: noop, hidden: ['medium.com'], setHidden: noop, counts: { saved: 3, read: 5 },
  })), /name="theme" checked="" value="system"|value="system" checked=""/);
  const holiday = (festive) => renderToStaticMarkup(createElement(Settings, { start: 'last', compact: true, themePref: 'system', festive, hidden: [], counts: { saved: 0, read: 0 } }));
  assert.match(holiday(false), /Festive mode/);
  assert.doesNotMatch(holiday(undefined), /Festive mode/); // the rest of the year there is nothing to switch
  assert.match(renderToStaticMarkup(createElement(Rewind, { onBack: noop, onOpen: noop, read: new Set() })), /HN Rewind/);
  const discHtml = renderToStaticMarkup(createElement(Discussion, { id: 1, known: SAMPLE_STORY, saved: true, onSave: noop, onBack: noop }));
  assert.match(discHtml, /Thread/);
  assert.match(discHtml, /aria-label="Share"/);
  assert.match(discHtml, /aria-label="Remove from saved"/);
  const cardHtml = renderToStaticMarkup(createElement(Post, { s: SAMPLE_STORY, m: marks, onOpen: noop, onHide: noop }));
  assert.match(cardHtml, /<h2 class="title"><a href="\/item\/1"/);
  assert.match(cardHtml, /class="av mark-sq"/);
  assert.match(cardHtml, /<div class="byline">.*?Hide stories from.*?<\/div>/); // hide sits by the domain, save by the counts
  assert.match(cardHtml, /class="actions">.*Save for later/);
  assert.match(cardHtml, /class="tops tops-skel"/);
  const quietCard = renderToStaticMarkup(createElement(Post, { s: { ...SAMPLE_STORY, descendants: 0 }, m: marks, onOpen: noop, onHide: noop }));
  assert.doesNotMatch(quietCard, /tops-skel/);
  const compactHtml = renderToStaticMarkup(createElement(CompactPost, { s: { ...SAMPLE_STORY, descendants: 1 }, m: marks, onOpen: noop, onHide: noop }));
  assert.match(compactHtml, /<h2 class="title"><a href="\/item\/1"/);
  assert.match(compactHtml, />1 comment<\/a>/);
  assert.match(compactHtml, /class="crow-meta">.*Save for later/);
  assert.match(renderToStaticMarkup(createElement(Search, { f: BLANK, setF: noop, label: 'Hacker News' })), /Filters/);
  const busySearch = renderToStaticMarkup(createElement(Search, { f: { ...BLANK, q: 'rust' }, setF: noop, busy: true, label: 'Hacker News' }));
  assert.match(busySearch, /aria-busy="true"/);
  assert.match(busySearch, /class="spin"/);
  assert.equal(typeof renderToStaticMarkup(createElement(InstallBar)), 'string');
  assert.match(renderToStaticMarkup(createElement(Cover, { s: SAMPLE_STORY, url: SAMPLE_STORY.url, onOpen: noop })), /HNPeek/);
  assert.match(renderToStaticMarkup(createElement(Thumb, { s: SAMPLE_STORY, url: SAMPLE_STORY.url, onOpen: noop })), /HNPeek/);
  const nfHtml = renderToStaticMarkup(createElement(NotFound, { path: '/nope', onHome: noop, onRewind: noop }));
  assert.match(nfHtml, /GET \/nope/);
  assert.match(nfHtml, /\[dead\]/);
});

test('Classics: every year has a drawer on both layouts, a sticker, and a comment on each thread', async () => {
  const { default: Cabinet, YEARS, DESK, PHONE } = await load('/src/components/Cabinet.jsx');
  for (const rows of [DESK, PHONE]) {
    assert.equal(rows.flatMap(([, ...w]) => w).length, YEARS.length);
    rows.forEach(([, ...w]) => assert.equal(w.reduce((a, b) => a + b), 60)); // a full row, or a drawer would slip into the next
  }
  assert.ok(YEARS.every((d) => d.sticker && d.list.every((s) => s.quote.id && s.quote.by && s.quote.text)));
  const html = renderToStaticMarkup(createElement(Cabinet, { open: noop, read: new Set() }));
  assert.equal(html.match(/class="cl"/g).length, YEARS.flatMap((d) => d.list).length); // shut drawers are in the page too, for search engines
  assert.match(html, /href="\/item\/8863#c9224"/);
});

test('every Rewind sticker sits on a story, at most one a year', async () => {
  const [{ STICKERS }, { default: stories }] = await Promise.all([load('/src/components/Sticker.jsx'), load('/src/rewind.json')]);
  const years = Object.keys(STICKERS).map((id) => new Date(stories.find((s) => s.id === Number(id)).time * 1000).getUTCFullYear());
  assert.equal(new Set(years).size, years.length);
});

test('Predictions: the game scores guesses and renders every state on computers and phones', async () => {
  const [{ default: Predict, Split, Deck, isRight, shuffle }, { default: archives }] = await Promise.all([load('/src/components/Predict.jsx'), load('/src/archives.json')]);
  const list = archives.predictions;
  const deals = Array.from({ length: 40 }, () => shuffle(list));
  assert.ok(deals.every((d) => new Set(d).size === list.length && d.at(-1).last)); // everyone has a turn, and the last word stays last
  assert.ok(new Set(deals.map((d) => d[0])).size > 5); // no two games alike
  assert.ok(isRight({ verdict: 'came true' }, '1') && isRight({ verdict: "didn't happen" }, '0') && isRight({ verdict: 'partly' }, '0'));
  assert.ok(!isRight({ verdict: 'came true' }, '0') && !isRight({ verdict: "didn't happen" }, '1'));
  const html = renderToStaticMarkup(createElement(Predict, { open: noop }));
  assert.match(html, /1 of 20/);
  assert.doesNotMatch(html, /didn’t happen/); // the answer isn't in the page before the guess
  const said = '1'.repeat(list.length);
  for (const View of [Split, Deck]) {
    for (const p of list) for (const s of [{}, { guess: '1' }, { guess: '0', told: true }]) renderToStaticMarkup(createElement(View, { p, list, said: '1', karma: 0, ok: s.guess === '1', open: noop, ...s }));
    assert.match(renderToStaticMarkup(createElement(View, { list, said })), /predictions%3Fscore%3D10/); // always saying right gets half
  }
});

test('ErrorBoundary renders children normally and shows recovery UI after an error', async () => {
  const { ErrorBoundary } = await load('/src/components/ui.jsx');

  const ok = renderToStaticMarkup(createElement(ErrorBoundary, { onReset: noop }, createElement('p', null, 'Safe')));
  assert.match(ok, /Safe/);

  assert.deepEqual(ErrorBoundary.getDerivedStateFromError(new Error('boom')), { failed: true });

  const boundary = new ErrorBoundary({ label: 'Back to Home', onReset: noop, children: createElement('p', null, 'Hidden') });
  boundary.state = { failed: true };
  const fallback = renderToStaticMarkup(boundary.render());
  assert.match(fallback, /Something went wrong/);
  assert.match(fallback, /Back to Home/);
});

test('nudges: the next comes right after a click, or on the next visit after ×, each once', async () => {
  const { nextNudge, NUDGES } = await load('/src/components/Nudge.jsx');
  const min = 60e3, now = 1e12, one = { seen: ['predictions'], at: now };
  assert.equal(nextNudge({ seen: [], at: 0 }, now)[0], 'predictions');
  assert.equal(nextNudge(one, now + 4 * min), undefined);
  assert.equal(nextNudge(one, now + 6 * min)[0], 'classics'); // a new visit
  assert.equal(nextNudge({ ...one, at: 0 }, now)[0], 'classics'); // clicked
  assert.equal(nextNudge(one, now + 60 * min, '1'), undefined); // closed or ignored in this visit
  assert.equal(nextNudge({ seen: NUDGES.map(([k]) => k), at: 0 }, now), undefined);
});

test('the teardown HTML the Worker sends is the markup the app draws', async () => {
  const { cardOf, feedOf } = await import('../worker/card.js');
  const ex = (id, o) => ({ id, by: 'bob', time: 1_700_000_000, replies: 3, text: 'It\'s <b>fast</b> & "small". '.repeat(30).trim(), hl: ['fast'], ...o });
  const d = {
    id: 42, title: 'Show HN: A <tiny> thing', url: 'https://www.example.com/a?b=1&c="2"', points: 1234, comments: 1500,
    map: {
      about: 'Someone\'s <script>alert(1)</script> thing.', by: 'alice', time: 1_700_000_000, total: 1500, rest: [3, 1],
      parts: [{ label: 'Is it <fast>?', n: 40, ex: [ex(1), ex(2, { replies: 1, by: 'amy' })] }, { label: 'Who pays?', n: 9, ex: [ex(3, { replies: 0, text: 'Short.', hl: [] })] }],
    },
  };
  const own = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    for (const row of [d, { ...d, title: 'Word', url: null }]) {
      globalThis.document.getElementById = () => ({ textContent: JSON.stringify(row) });
      own.moduleGraph.invalidateAll(); // Dissected.jsx reads the page's teardown once, when it loads
      const { DissectedItem } = await own.ssrLoadModule('/src/components/Dissected.jsx');
      const html = renderToStaticMarkup(createElement(DissectedItem, { id: 42, onOpen: noop, onBack: noop }));
      assert.equal(cardOf(row).replaceAll('&#39;', '&#x27;'), html.slice(html.indexOf('<article'), html.indexOf('</article>') + 10));
    }
    const feed = { items: [d, { ...d, id: 43 }], next: 5 };
    globalThis.document.getElementById = () => ({ textContent: JSON.stringify(feed) });
    own.moduleGraph.invalidateAll();
    const { default: Dissected } = await own.ssrLoadModule('/src/components/Dissected.jsx');
    const html = renderToStaticMarkup(createElement(Dissected, { onOpen: noop, onItem: noop }));
    assert.equal(`${feedOf(feed).replaceAll('&#39;', '&#x27;')}</div>`, html.slice(html.indexOf('<article')));
  } finally {
    globalThis.document.getElementById = () => null;
    await own.close();
  }
});

test('the logo dresses up for the holidays only', async () => {
  const { lookOf, FRONT } = await load('/src/components/Holiday.jsx');
  const { Logo } = await load('/src/components/ui.jsx');
  const on = (m, d, r = 0) => lookOf(new Date(2026, m - 1, d), r);
  assert.deepEqual([on(12, 14), on(1, 3), on(7, 1)], [undefined, undefined, undefined]);
  assert.deepEqual([0, .5, .99].map((r) => on(12, 25, r)), ['santa', 'reindeer', 'snow']);
  assert.deepEqual([on(12, 15), on(12, 30), on(12, 31), on(1, 2)], ['santa', 'santa', 'party', 'party']);
  // the pupils are the 3rd and 4th circle: a look must not add any
  for (const look of [undefined, ...Object.keys(FRONT)]) assert.equal(renderToStaticMarkup(createElement(Logo, { look })).split('<circle').length - 1, 4);
});
