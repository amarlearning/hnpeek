// HN data access and pure helpers. Firebase for lists and items, Algolia for full trees.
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

export const getJSON = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));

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

// Has the top of a feed changed since the reader loaded it? now and seen are id lists, n is how far down to look.
export const hasNew = (now, seen, n) => now.slice(0, n).some((id) => !seen.includes(id));

// Which build a page belongs to: its main script and stylesheet, whose names change with every code change.
export const buildOf = (html) => [...new Set(html.match(/\/assets\/index-[\w-]+\.(?:js|css)/g))].sort().join(' ');

// Single-request front page via Algolia: 30 stories in 1 HTTP round-trip instead of 1 + 15 Firebase calls.
export const hitToPost = (h) => ({
  s: {
    id: Number(h.objectID),
    title: h.title,
    by: h.author,
    score: h.points ?? 0,
    descendants: h.num_comments ?? 0,
    url: h.url || undefined,
    time: h.created_at_i,
    text: h.story_text || '',
    type: h._tags?.includes('job') ? 'job' : 'story',
  },
});
export const frontPage = cached(() => getJSON(`${AL}/search?tags=front_page&hitsPerPage=30`).then((d) => (d.hits || []).map(hitToPost)), 1, 45_000);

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
          ? `<a class="url-chip" href="${esc(h)}" target="_blank" rel="noopener nofollow" title="${esc(h)}">↗ ${esc(shortUrl(h))}</a>`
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
    return cs.filter((c) => c && !c.deleted && !c.dead && c.text).slice(0, 2);
  } catch { return []; }
};

export const fetchPosts = async (ids) =>
  (await Promise.all(ids.map(item))).filter((s) => s && !s.deleted && !s.dead).map((s) => ({ s }));

// Algolia tree helpers
export const size = (n) => (n.children || []).reduce((a, c) => a + 1 + size(c), 0);
export const valid = (n) => n && n.author && n.text;

export const SORTS = [['top', 'Top'], ['discussed', 'Most discussed'], ['new', 'Newest']];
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
// the site match and the Top / Most discussed sorts run here on the hits it returns.
export const BLANK = { q: '', days: 0, points: 0, comments: 0, sort: 'best', site: '' };
export const PERIODS = [[0, 'Any time'], [1, '24h'], [7, 'Week'], [30, 'Month'], [365, 'Year']];
export const MIN_POINTS = [0, 100, 300, 500];
export const MIN_COMMENTS = [0, 50, 100, 300];
export const SEARCH_SORTS = [['best', 'Best match'], ['new', 'Newest'], ['top', 'Top'], ['discussed', 'Most discussed']];
const TAGS = { showstories: 'show_hn', askstories: 'ask_hn' };
export const isSearch = (f) => Boolean(f.q.trim() || f.site.trim() || f.days || f.points || f.comments || f.sort !== 'best');
export const siteOf = (s) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');

const VALID_DAYS = new Set(PERIODS.map(([v]) => v));
const VALID_POINTS = new Set(MIN_POINTS);
const VALID_COMMENTS = new Set(MIN_COMMENTS);
const VALID_SORTS = new Set(SEARCH_SORTS.map(([v]) => v));

export const searchFromQuery = (qs = '') => {
  const p = new URLSearchParams(qs);
  const days = Number(p.get('days') || 0);
  const points = Number(p.get('points') || 0);
  const comments = Number(p.get('comments') || 0);
  const sort = p.get('sort') || 'best';
  return {
    q: p.get('q') || '',
    days: VALID_DAYS.has(days) ? days : 0,
    points: VALID_POINTS.has(points) ? points : 0,
    comments: VALID_COMMENTS.has(comments) ? comments : 0,
    sort: VALID_SORTS.has(sort) ? sort : 'best',
    site: p.get('site') || '',
  };
};

export const searchToQuery = (f) => {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.days) p.set('days', String(f.days));
  if (f.points) p.set('points', String(f.points));
  if (f.comments) p.set('comments', String(f.comments));
  if (f.sort && f.sort !== 'best') p.set('sort', f.sort);
  if (f.site.trim()) p.set('site', f.site.trim());
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const searchUrl = (f, feed, now = Date.now()) => {
  const site = siteOf(f.site);
  const nf = [f.points && `points>=${f.points}`, f.comments && `num_comments>=${f.comments}`, f.days && `created_at_i>${Math.floor(now / 1000) - f.days * 86400}`].filter(Boolean);
  // ponytail: one page of 100 hits; with a site set, the words only filter titles inside those 100.
  const p = new URLSearchParams({ tags: TAGS[feed] || 'story', hitsPerPage: '100', query: site || f.q.trim(), attributesToRetrieve: 'title,url,points,num_comments' });
  // Titles only, no typo matching: with Top / Most discussed, 'trust' hits for 'rust' would sort above real matches.
  p.set('restrictSearchableAttributes', site ? 'url' : 'title');
  p.set('typoTolerance', 'false');
  if (nf.length) p.set('numericFilters', nf.join(','));
  return `${AL}/${f.sort === 'new' ? 'search_by_date' : 'search'}?${p}`;
};

export const rankHits = (hits, f) => {
  const site = siteOf(f.site), q = f.q.trim().toLowerCase();
  let h = hits;
  if (site) h = h.filter((x) => { const d = domainOf(x.url || ''); return (d === site || d.endsWith('.' + site)) && (!q || x.title.toLowerCase().includes(q)); });
  if (f.sort === 'top') h = [...h].sort((a, b) => b.points - a.points);
  if (f.sort === 'discussed') h = [...h].sort((a, b) => b.num_comments - a.num_comments);
  return h.map((x) => Number(x.objectID));
};
export const searchIds = (f, feed) => getJSON(searchUrl(f, feed)).then((r) => rankHits(r.hits || [], f));
