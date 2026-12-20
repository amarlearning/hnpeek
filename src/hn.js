// HN data access and pure helpers. Firebase for lists and items, Algolia for full trees.
export const FB = 'https://hacker-news.firebaseio.com/v0';
export const AL = 'https://hn.algolia.com/api/v1';

export const FEEDS = [
  { key: 'topstories', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { key: 'beststories', label: 'Best', icon: 'M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.3 9.3l6.1-.7z' },
  { key: 'newstories', label: 'New', icon: 'M12 3v18M3 12h18' },
  { key: 'showstories', label: 'Show HN', icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  { key: 'askstories', label: 'Ask HN', icon: 'M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.4M12 18h.01' },
];

const PALETTE = ['#E4572E', '#2E86AB', '#1B998B', '#7B2D8E', '#C2185B', '#3D5A80', '#D1495B', '#00798C', '#5C6F2B', '#8F4A12', '#30638E', '#A23B72'];

export const getJSON = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
export const item = (id) => getJSON(`${FB}/item/${id}.json`);
export const tree = (id) => getJSON(`${AL}/items/${id}`);

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const color = (s) => PALETTE[hash(s) % PALETTE.length];
export const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const httpUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : undefined);
export const ago = (t) => { const m = Math.max(1, Math.round((Date.now() / 1000 - t) / 60)); return m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; };
export const plain = (html) => new DOMParser().parseFromString(String(html ?? '').replace(/<p>/g, ' '), 'text/html').body.textContent;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// HN comment HTML -> safe HTML: only p, i, pre, code and http(s) links survive.
export const clean = (html) => {
  const walk = (n) => {
    if (n.nodeType === 3) return esc(n.textContent);
    const inner = [...n.childNodes].map(walk).join('');
    switch (n.nodeName) {
      case 'P': return `<p>${inner}</p>`;
      case 'I': case 'EM': return `<i>${inner}</i>`;
      case 'PRE': return `<pre>${inner}</pre>`;
      case 'CODE': return `<code>${inner}</code>`;
      case 'A': { const h = n.getAttribute('href') || ''; return httpUrl(h) ? `<a href="${esc(h)}" target="_blank" rel="noopener nofollow">${inner}</a>` : inner; }
      default: return inner;
    }
  };
  return walk(new DOMParser().parseFromString(String(html ?? ''), 'text/html').body);
};

export const kindOf = (s) => s.type === 'job' ? 'Job' : /^Show HN/i.test(s.title) ? 'Show HN' : /^Ask HN/i.test(s.title) ? 'Ask HN' : /^Launch HN/i.test(s.title) ? 'Launch HN' : '';
export const cleanTitle = (t) => String(t).replace(/^(Show|Ask|Launch) HN:\s*/i, '');

// Top 2 comments in HN's own order (kids), skipping deleted and dead ones.
const topComments = (s) => Promise.all((s.kids || []).slice(0, 4).map(item))
  .then((cs) => cs.filter((c) => c && !c.deleted && !c.dead && c.text).slice(0, 2))
  .catch(() => []);

export const fetchPosts = async (ids) => {
  const stories = (await Promise.all(ids.map(item))).filter((s) => s && !s.deleted && !s.dead);
  const tops = await Promise.all(stories.map(topComments));
  return stories.map((s, i) => ({ s, top: tops[i] }));
};

// Algolia tree helpers
export const size = (n) => (n.children || []).reduce((a, c) => a + 1 + size(c), 0);
export const valid = (n) => n && n.author && n.text;
export const flatten = (n) => (n.children || []).filter(valid).flatMap((c) => [{ c, to: n.author }, ...flatten(c)]);

export const SORTS = [['top', 'Top'], ['discussed', 'Most discussed'], ['new', 'Newest']];
export const sortComments = (t, story, how) => {
  const kids = (t.children || []).filter(valid);
  if (how === 'discussed') return [...kids].sort((a, b) => size(b) - size(a));
  if (how === 'new') return [...kids].sort((a, b) => b.created_at_i - a.created_at_i);
  // Algolia order isn't ranked: use the story's Firebase kids order.
  const rank = new Map((story.kids || []).map((id, i) => [id, i]));
  return [...kids].sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
};

// Dissected candidates: >= 40 comments, ranked by comments per point.
export const candidates = (stories) => stories.filter((s) => (s.descendants || 0) >= 40)
  .map((s) => ({ s, heat: (s.descendants || 0) / Math.max(1, s.score || 1) }))
  .sort((a, b) => b.heat - a.heat).slice(0, 5);
