// HN data access and pure helpers. Firebase for lists and items, Algolia for full trees.
import { FIRST_ID, MIN_COMMENTS } from './dissected.js';

export const FB = 'https://hacker-news.firebaseio.com/v0';
export const AL = 'https://hn.algolia.com/api/v1';

export const FEEDS = [
  { key: 'topstories', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { key: 'newstories', label: 'New', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2' },
  { key: 'showstories', label: 'Show HN', icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  { key: 'askstories', label: 'Ask HN', icon: 'M12 20.5a8.5 8.5 0 1 0-7.4-4.3L3.5 20.5l4.4-1.1a8.5 8.5 0 0 0 4.1 1.1zM10 9.6a2.1 2.1 0 1 1 3 1.9c-.6.3-1 .8-1 1.5M12 15.5h.01' },
];

// Deep fields that keep the cover's off-white text above 4.5:1. See siteColor for how sites share them.
export const PALETTE = [
  '#3A44A6', '#1F1F1D', '#1F6B47', '#9A3B22', '#5E3A78', '#1C5A69', '#7A5A12', '#2D4F8E', '#8A2F4F', '#3F5A2A',
  '#9B2C7E', '#6D3FC0', '#B81D3C', '#0F766E', '#4F5B6B', '#5B3A29', '#1B2A5C', '#1D6FA5', '#66690F', '#4A1D3F',
];

// index.html may have asked already, before this file was here (window.early). Each of those answers is used once, so a retry asks again.
export const getJSON = (u) => {
  const early = globalThis.early?.[u];
  if (early) { delete globalThis.early[u]; return early; }
  return fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
};

// In-memory TTL cache for in-flight and recent responses; failures evict so retries hit the network.
export const cached = (fn, max, ttl = 120_000) => {
  const m = new Map();
  return (key) => {
    const hit = m.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.p;
    m.delete(key);
    if (m.size >= max) m.delete(m.keys().next().value);
    const p = fn(key).catch((e) => { if (m.get(key)?.p === p) m.delete(key); throw e; });
    m.set(key, { at: Date.now(), p });
    return p;
  };
};

export const item = cached((id) => getJSON(`${FB}/item/${id}.json`), 500, 60_000);
export const tree = cached((id) => getJSON(`${AL}/items/${id}`), 50, 45_000);
export const feedIds = cached((feed) => getJSON(`${FB}/${feed}.json`), 10, 45_000);

// How many stories near the top of a feed are new since the reader loaded it? now and seen are id lists, n is how far down to look.
export const newCount = (now, seen, n) => now.slice(0, n).filter((id) => !seen.includes(id)).length;

// Which build a page belongs to: its main script and stylesheet, whose names change with every code change.
export const buildOf = (html) => [...new Set(html.match(/\/assets\/index-[\w-]+\.(?:js|css)/g))].sort().join(' ');

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const color = (s) => PALETTE[hash(s) % PALETTE.length];
// A site starts from its own color but skips the ones the last 12 new sites took, so stories next to
// each other don't match. It then keeps that color until the page is reloaded.
const given = new Map();
export const siteColor = (dom) => {
  if (!given.has(dom)) {
    const recent = [...given.values()].slice(-12);
    let i = hash(dom) % PALETTE.length;
    while (recent.includes(PALETTE[i])) i = (i + 1) % PALETTE.length;
    given.set(dom, PALETTE[i]);
  }
  return given.get(dom);
};
export const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const httpUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : undefined);
// Age as 5m / 3h / 12d / 4mo / 14y; the full date goes in the hover title (when()).
export const ago = (t, now = Date.now() / 1000) => {
  const m = Math.max(1, Math.round((now - t) / 60)), d = Math.floor(m / 1440);
  return m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : d < 60 ? d + 'd' : d < 365 ? Math.floor(d / 30.44) + 'mo' : Math.floor(d / 365.25) + 'y';
};
export const when = (t) => new Date(t * 1000).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
export const plain = (html) => new DOMParser().parseFromString(String(html ?? '').replace(/<p>/g, ' '), 'text/html').body.textContent;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The HN story or comment a link points to (item?id=1, or the comment in item?id=1#2), or 0. Also HNPeek's own links.
export const hnLink = (href) => {
  try {
    const u = new URL(href);
    const id = u.hostname === 'news.ycombinator.com' && u.pathname === '/item' ? u.searchParams.get('id') : u.hostname === 'hnpeek.com' && u.pathname.match(/^\/item\/(\d+)\/?$/)?.[1];
    return Number(u.hash.match(/^#c?(\d+)$/)?.[1] || (/^\d+$/.test(id) && id)) * (id ? 1 : 0) || 0;
  } catch { return 0; }
};

// Shorten bare URLs into readable domain/path chips ("worrydream.com/refs/Licklider…").
const shortUrl = (u) => {
  try {
    const x = new URL(u);
    const host = x.hostname.replace(/^www\./, '');
    const path = (x.pathname === '/' ? '' : x.pathname) + x.search;
    const full = host + path;
    return full.length > 38 ? full.slice(0, 37) + '…' : full;
  } catch { return u; }
};

// HN comment HTML -> safe HTML: only p, blockquote.q, i, pre, code and http(s) links survive.
// Turns HN's ">quoted" lines into styled blockquotes and bare URLs into compact chips.
export const clean = (html) => {
  const walk = (n) => {
    if (n.nodeType === 3) return esc(n.textContent);
    const inner = [...n.childNodes].map(walk).join('');
    switch (n.nodeName) {
      case 'P': {
        const t = n.textContent || '';
        if (/^\s*>/.test(t)) return `<blockquote class="q">${inner.replace(/^\s*&gt;\s*/, '')}</blockquote>`;
        return `<p>${inner}</p>`;
      }
      case 'I': case 'EM': return `<i>${inner}</i>`;
      case 'PRE': return `<pre>${inner}</pre>`;
      case 'CODE': return `<code>${inner}</code>`;
      case 'A': {
        const h = n.getAttribute('href') || '';
        if (!httpUrl(h)) return inner;
        const bare = /^https?:\/\//i.test((n.textContent || '').trim());
        return bare
          ? `<a class="url-chip" href="${esc(h)}" target="_blank" rel="noopener nofollow" title="${esc(h)}">${hnLink(h) ? '' : '↗ '}${esc(shortUrl(h))}</a>`
          : `<a href="${esc(h)}" target="_blank" rel="noopener nofollow">${inner}</a>`;
      }
      default: return inner;
    }
  };
  const body = new DOMParser().parseFromString(String(html ?? ''), 'text/html').body;
  // HN's first paragraph is often bare text nodes before the first <p>; handle leading ">quote" there too.
  let out = '';
  let lead = '';
  const flushLead = () => {
    if (!lead) return;
    out += /^\s*&gt;/.test(lead) ? `<blockquote class="q">${lead.replace(/^\s*&gt;\s*/, '')}</blockquote>` : `<p>${lead}</p>`;
    lead = '';
  };
  for (const child of body.childNodes) {
    if (child.nodeName === 'P' || child.nodeName === 'PRE') {
      flushLead();
      out += walk(child);
    } else {
      lead += walk(child);
    }
  }
  flushLead();
  return out;
};

export const kindOf = (s) => s.type === 'job' ? 'Job' : /^Show HN/i.test(s.title) ? 'Show HN' : /^Ask HN/i.test(s.title) ? 'Ask HN' : /^Launch HN/i.test(s.title) ? 'Launch HN' : '';
export const cleanTitle = (t) => String(t).replace(/^(Show|Ask|Launch) HN:\s*/i, '');

// Top 2 comments in HN's own order (kids), skipping deleted and dead ones.
// Cards fetch their own top comments after they appear, so a page waits on the stories only.
export const topComments = async (s) => {
  try {
    const kids = s.kids || (await item(s.id))?.kids || [];
    const cs = await Promise.all(kids.slice(0, 4).map(item));
    return cs.filter((c) => c && !c.deleted && !c.dead && c.text);
  } catch { return []; }
};

export const fetchPosts = async (ids) =>
  (await Promise.all(ids.map(item))).filter((s) => s && !s.deleted && !s.dead).map((s) => ({ s }));

// Algolia tree helpers
export const size = (n) => (n.children || []).reduce((a, c) => a + 1 + size(c), 0);
export const valid = (n) => n && n.author && n.text;

export const SORTS = [['top', 'HN order'], ['discussed', 'Most discussed'], ['new', 'Newest']];
export const sortComments = (t, story, how) => {
  const kids = (t.children || []).filter(valid);
  if (how === 'discussed') return [...kids].sort((a, b) => size(b) - size(a));
  if (how === 'new') return [...kids].sort((a, b) => b.created_at_i - a.created_at_i);
  // Algolia order isn't ranked: use the story's Firebase kids order.
  const rank = new Map((story.kids || []).map((id, i) => [id, i]));
  return [...kids].sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
};

// Generated post images (no network): pick a template from what the story already has.
const REPO_HOSTS = ['github.com', 'gitlab.com', 'codeberg.org'];
const SPLIT = [' – ', ' — ', ' - ', ': ', ', '];
const SOFT_SPLIT = / (for|that|with|in|to|built on|using) /i;

// "Supergif – Rethinking GIF compression" -> ["Supergif", "Rethinking GIF compression"]
// "A web browser for going down rabbit holes" -> ["A web browser", "for going down rabbit holes"]
export const splitName = (t) => {
  for (const sep of SPLIT) {
    const i = t.indexOf(sep);
    if (i > 0) return [t.slice(0, i), t.slice(i + sep.length)];
  }
  const m = t.slice(1).match(SOFT_SPLIT);
  return m ? [t.slice(0, m.index + 1), t.slice(m.index + 2)] : [t, ''];
};

// First sentence of plain text, capped so the card never overflows.
export const firstLine = (txt, max = 140) => {
  const t = String(txt ?? '').replace(/\s+/g, ' ').trim();
  const s = (t.match(/^.+?[.?!](?=\s|$)/) || [t])[0];
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
};

export const coverOf = (s) => {
  const url = httpUrl(s.url);
  const dom = url ? domainOf(url) : '';
  if (kindOf(s) === 'Show HN') {
    const [name, tagline] = splitName(cleanTitle(s.title));
    return { kind: 'launch', name, tagline, dom };
  }
  if (!url) return { kind: 'question', label: (s.title.match(/^\w+ HN/i) || ['Hacker News'])[0], text: s.text, title: s.title };
  const path = url.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  const [owner, repo] = path.split('/').filter(Boolean);
  if (REPO_HOSTS.includes(dom) && repo) return { kind: 'repo', host: dom, owner, repo };
  return { kind: 'domain', dom, path, color: siteColor(dom) };
};

// Search: Algolia over every HN story, scoped to the feed's kind. Filters run in Algolia;
// the site match, the Big arguments rule and the points / comments sorts run here on the hits it returns.
export const BLANK = { q: '', days: 0, points: 0, comments: 0, sort: '', site: '', pick: '' };
export const PERIODS = [[1, '24h', 'Past 24 hours'], [7, 'Week', 'Past week'], [30, 'Month', 'Past month'], [365, 'Year', 'Past year'], [0, 'All', 'All time']];
export const STEPS = [0, 50, 100, 200, 300, 500, 1000]; // the points and comments sliders
export const SEARCH_SORTS = ['best', 'new', 'top', 'discussed'];
// One-tap picks on Home. Two carry a rule no filter can say: more comments than points, and few comments on a story over a day old.
export const PICKS = [
  { key: 'today', label: 'Today’s best', about: 'Most points in 24 hours', mood: 'up', f: { days: 1, sort: 'top' } },
  { key: 'arguments', label: 'Big arguments', about: 'More comments than points', mood: 'mad', f: { days: 7, comments: 100, sort: 'discussed' } },
  { key: 'gems', label: 'Quiet gems', about: 'Good posts, few comments', mood: 'sly', f: { days: 7, points: 50, sort: 'top' } },
];
export const GEM_MAX = 20; // comments
const pickOf = (key) => PICKS.find((p) => p.key === key);
export const withPick = (key) => ({ ...BLANK, ...pickOf(key).f, pick: key });
const TAGS = { showstories: 'show_hn', askstories: 'ask_hn' };
// No sort picked: words or a site show the newest first, or years-old hits would top a news search; anything else keeps Algolia's order.
export const worded = (f) => Boolean(f.q.trim() || f.site.trim());
export const sortOf = (f) => f.sort || (worded(f) ? 'new' : 'best');
export const isSearch = (f) => Boolean(worded(f) || f.days || f.points || f.comments || (f.sort && f.sort !== 'best'));
export const siteOf = (s) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');

// HN files most x.com links under twitter.com, so either name means both. "github" is enough for github.com.
const sitesOf = (site) => (/^(x|twitter)(\.com)?$/.test(site) ? ['twitter.com', 'x.com'] : [site]);
const onSite = (d, site) => sitesOf(site).some((s) => d === s || d.endsWith('.' + s) || (!s.includes('.') && d.split('.').includes(s)));

// One change to the filters. Filtering the plain feed starts with the past week, or old favourites would bury today's stories
// (words and a site search all time). A pick keeps its extra rule until the time, points or comments change.
export const change = (f, o) => {
  const next = { ...f, ...o };
  if ('days' in o || 'points' in o || 'comments' in o) next.pick = '';
  if (!isSearch(f) && (o.points || o.comments || (o.sort && o.sort !== 'best'))) next.days = 7;
  if (o.days === 0 && !isSearch(next)) next.sort = 'top'; // "All" on its own: the feed has no all-time order, so most points
  return next;
};

const VALID_DAYS = new Set(PERIODS.map(([v]) => v));
const VALID_STEPS = new Set(STEPS);
const VALID_SORTS = new Set(SEARCH_SORTS);

export const searchFromQuery = (qs = '') => {
  const p = new URLSearchParams(qs);
  const base = pickOf(p.get('pick')) ? withPick(p.get('pick')) : BLANK;
  const num = (k, ok) => { const v = Number(p.get(k) || 0); return !base.pick && ok.has(v) ? v : base[k]; };
  return {
    q: p.get('q') || '',
    days: num('days', VALID_DAYS),
    points: num('points', VALID_STEPS),
    comments: num('comments', VALID_STEPS),
    sort: VALID_SORTS.has(p.get('sort')) ? p.get('sort') : base.sort,
    site: p.get('site') || '',
    pick: base.pick,
  };
};

// A search link names its feed (?in=ask), so it finds the same stories for everyone. No name means Home.
const FEED_IN = { newstories: 'new', showstories: 'show', askstories: 'ask' };
export const feedFromQuery = (qs = '') => { const k = new URLSearchParams(qs).get('in'); return Object.keys(FEED_IN).find((x) => FEED_IN[x] === k) || 'topstories'; };

export const searchToQuery = (f, feed) => {
  const p = new URLSearchParams();
  const base = f.pick ? withPick(f.pick) : BLANK;
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.pick) p.set('pick', f.pick);
  for (const k of ['days', 'points', 'comments', 'sort']) if (f[k] !== base[k]) p.set(k, String(f[k]));
  if (f.site.trim()) p.set('site', f.site.trim());
  if (FEED_IN[feed] && isSearch(f)) p.set('in', FEED_IN[feed]);
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const searchUrl = (f, feed, now = Date.now()) => {
  const site = siteOf(f.site), t = Math.floor(now / 1000);
  const nf = [f.points && `points>=${f.points}`, f.comments && `num_comments>=${f.comments}`, f.days && `created_at_i>${t - f.days * 86400}`,
    ...(f.pick === 'gems' ? [`num_comments<=${GEM_MAX}`, `created_at_i<${t - 86400}`] : [])].filter(Boolean);
  // ponytail: one page of 100 hits.
  // Big arguments drops most hits in rankHits, so it asks for the whole week's busy threads (~200).
  const p = new URLSearchParams({ tags: TAGS[feed] || 'story', hitsPerPage: f.pick === 'arguments' ? '300' : '100', query: `${site} ${f.q.trim()}`.trim(), attributesToRetrieve: 'title,url,points,num_comments' });
  // Titles only, no typo matching: with Top / Most discussed, 'trust' hits for 'rust' would sort above real matches.
  p.set('restrictSearchableAttributes', !site ? 'title' : f.q.trim() ? 'title,url' : 'url');
  p.set('typoTolerance', 'false');
  if (nf.length) p.set('numericFilters', nf.join(','));
  return `${AL}/${sortOf(f) === 'new' ? 'search_by_date' : 'search'}?${p}`;
};

export const rankHits = (hits, f) => {
  const site = siteOf(f.site), words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  let h = f.pick === 'arguments' ? hits.filter((x) => x.num_comments > x.points) : hits;
  if (site) h = h.filter((x) => { const d = domainOf(x.url || ''); return onSite(d, site) && words.every((w) => x.title.toLowerCase().includes(w)); });
  if (f.sort === 'top') h = [...h].sort((a, b) => b.points - a.points);
  if (f.sort === 'discussed') h = [...h].sort((a, b) => b.num_comments - a.num_comments);
  return h.map((x) => Number(x.objectID));
};
export const searchIds = async (f, feed) => {
  const sites = sitesOf(siteOf(f.site));
  const pages = await Promise.all(sites.map((site) => getJSON(searchUrl({ ...f, site }, feed))));
  const hits = pages.flatMap((r) => r.hits || []);
  if (sites.length > 1) hits.sort((a, b) => (sortOf(f) === 'new' ? b.objectID - a.objectID : b.points - a.points)); // two lists become one; ids grow with time
  return rankHits(hits, f);
};

// Where a thread leads next. Does it have a teardown? Only asks the server for threads that could.
const teardown = cached((id) => getJSON(`/api/dissected/${id}?v=2`), 50, 300_000);
export const hasTeardown = async (s) => {
  if (s.id < FIRST_ID || (s.descendants ?? 0) < MIN_COMMENTS) return false;
  try { return Boolean((await teardown(s.id)).item.map); } catch { return false; }
};
// The week's biggest argument the reader hasn't opened yet (the Big arguments pick, most comments first). null if none.
const argumentIds = cached(() => searchIds(withPick('arguments'), 'topstories'), 1, 600_000);
export const nextArgument = async (id, read, hidden) => {
  try {
    for (const x of await argumentIds('week')) {
      if (x === id || read.has(x)) continue;
      const s = await item(x);
      if (s && !s.deleted && !s.dead && !hidden.includes(domainOf(s.url || ''))) return s;
    }
  } catch {}
  return null;
};

// Something shared to HNPeek from another app (?url=, ?text= or ?title=, whichever that app fills in): an HN thread's id, or a link to look up.
export const sharedFrom = (qs = '') => {
  const p = new URLSearchParams(qs), all = ['url', 'text', 'title'].map((k) => p.get(k) || '').join(' ');
  const id = all.match(/(?:news\.ycombinator\.com\/item\?(?:\S*&)?id=|hnpeek\.com\/item\/|web\+hn:\/*)(\d+)/i)?.[1];
  return { id: id ? Number(id) : 0, url: httpUrl(all.match(/https?:\/\/[^\s<>"]+/i)?.[0]) || '', title: p.get('title') || '' };
};
// The same page whatever the link carries along: no protocol, www, #part, trailing slash or tracking.
export const samePage = (u) => {
  try {
    const x = new URL(u);
    [...x.searchParams.keys()].filter((k) => /^(utm_|fbclid$|gclid$|ref$)/.test(k)).forEach((k) => x.searchParams.delete(k));
    return (domainOf(u) + x.pathname.replace(/\/+$/, '') + x.search).toLowerCase();
  } catch { return ''; }
};
// Where a shared link leads: { id, focus } (focus: a comment in it), or null when HN has never had it.
export const findThread = async ({ id, url }) => {
  if (id) {
    const s = await item(id);
    return !s ? null : s.type === 'comment' ? { id: (await tree(id)).story_id, focus: id } : { id };
  }
  if (!url) return null;
  const want = samePage(url);
  const p = new URLSearchParams({ tags: 'story', hitsPerPage: '50', query: want.split('?')[0].slice(0, 300), restrictSearchableAttributes: 'url', typoTolerance: 'false', attributesToRetrieve: 'url,num_comments' });
  const hits = (await getJSON(`${AL}/search?${p}`)).hits.filter((h) => samePage(h.url) === want).sort((a, b) => (b.num_comments || 0) - (a.num_comments || 0));
  return hits[0] ? { id: Number(hits[0].objectID) } : null;
};

// Saved, read and hidden lists. Every change starts from what is stored now, not from what this tab loaded:
// another tab may have changed the list since.
export const readList = (k) => { try { return JSON.parse(localStorage[k] || '[]'); } catch { return []; } };
export const editList = (k, change) => {
  const next = change(readList(k));
  localStorage[k] = JSON.stringify(next);
  return next;
};
