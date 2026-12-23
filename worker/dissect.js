// Pure helpers for Dissected: turn an Algolia thread into prompt text, and check the model's receipts.

// A map of the discussion, not a summary of the article: each slide points into the thread.
export const KINDS = ['What it’s about', 'Main arguments', 'Where they disagree', 'Best counterargument', 'Claims to check', 'Open questions'];
const NAMED = new Set(['Best counterargument']); // slides that credit the commenter by name

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// HN comment HTML -> plain text. Paragraphs become blank lines.
export const toText = (html = '') => html
  .replace(/<p>/g, '\n\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#'
    ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1))
    : ENTITIES[e] ?? m)
  .trim();

// The prompt marks what HN users wrote with <thread> and <c>. Typed by a user, those tags get ‹ instead of <,
// so nobody can close the block early and pass their words off as ours.
const fence = (s = '') => s.replace(/<(?=\s*\/?\s*(?:thread|c)\b)/gi, '‹');

// The user message for the model: everything from HN, title and post text included, inside one <thread>.
export const promptOf = (story, thread) => `<thread>\nTitle: ${fence(story.title)}\nURL: ${fence(story.url || '(text post)')}\nPoints: ${story.score}\n${story.text ? `Post text: ${fence(toText(story.text))}\n` : ''}\n${thread}\n</thread>`;

// Quotes are compared after evening out whitespace, curly quotes and fence()'s ‹, nothing else.
const norm = (s) => s.replace(/‹/g, '<').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// Flatten the tree: id -> { by, text, replies }, in thread order, plus the prompt text.
export const readThread = (story) => {
  const comments = new Map();
  const lines = [];
  const walk = (node, depth) => {
    for (const c of node.children || []) {
      if (!c.text || !c.author) { walk(c, depth + 1); continue; }
      const text = toText(c.text);
      comments.set(c.id, { by: c.author, text, replies: (c.children || []).filter((k) => k.text).length });
      lines.push(`<c id="${c.id}" by="${c.author}" depth="${depth}" replies="${comments.get(c.id).replies}">\n${fence(text)}\n</c>`);
      walk(c, depth + 1);
    }
  };
  walk(story, 0);
  return { comments, text: lines.join('\n') };
};

// The comment a quote really comes from: the one it names if the quote is there, else the
// first comment that contains it word for word (models often cite the wrong id). null if none.
const source = (q, comments, all) => {
  const t = norm(q.quote ?? '');
  if (t.length < 12) return null;
  const named = comments.get(q.comment_id);
  if (named && norm(named.text).includes(t)) return q.comment_id;
  return all.find(([, text]) => text.includes(t))?.[0] ?? null;
};

// Each point is one sentence with the quote behind it. Keep only points whose quote is word for word in
// a real comment (for "Open questions", one with no replies), and only slides left with at least one
// (both sides for "Where they disagree"). Sources link the comment holding each quote.
export const verify = (slides, comments) => {
  const all = [...comments].map(([id, c]) => [id, norm(c.text)]);
  return slides.flatMap((s) => {
    if (!KINDS.includes(s.kind) || !s.title?.trim()) return [];
    const points = (s.points ?? []).flatMap((p) => {
      const id = source(p, comments, all);
      if (!p.text?.trim() || id === null || (s.kind === 'Open questions' && comments.get(id).replies > 0)) return [];
      return [{ text: p.text.trim(), source: { id, by: comments.get(id).by, quote: p.quote } }];
    });
    if (points.length < (s.kind === 'Where they disagree' ? 2 : 1)) return [];
    const sources = points.map((p) => p.source);
    const by = NAMED.has(s.kind) ? [...new Set(sources.map((x) => x.by))].join(' · ') : undefined;
    return [{ kind: s.kind, title: s.title.trim(), body: points.map((p) => p.text).join('\n'), by, sources }];
  }).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
};
