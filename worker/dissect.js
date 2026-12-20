// Pure helpers for Dissected: turn an Algolia thread into prompt text, and check the model's receipts.

export const KINDS = ['What it is', 'The consensus', 'Best pushback', 'The expert', 'The tangent', 'Nobody answered', 'Vibe check'];
const NAMED = new Set(['Best pushback', 'The expert']); // slides that credit the commenter by name

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// HN comment HTML -> plain text. Paragraphs become blank lines.
export const toText = (html = '') => html
  .replace(/<p>/g, '\n\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#'
    ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1))
    : ENTITIES[e] ?? m)
  .trim();

// Quotes are compared after evening out whitespace and curly quotes, nothing else.
const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// Flatten the tree: id -> { by, text, replies }, in thread order, plus the prompt text.
export const readThread = (story) => {
  const comments = new Map();
  const lines = [];
  const walk = (node, depth) => {
    for (const c of node.children || []) {
      if (!c.text || !c.author) { walk(c, depth + 1); continue; }
      const text = toText(c.text);
      comments.set(c.id, { by: c.author, text, replies: (c.children || []).filter((k) => k.text).length });
      lines.push(`<c id="${c.id}" by="${c.author}" depth="${depth}" replies="${comments.get(c.id).replies}">\n${text}\n</c>`);
      walk(c, depth + 1);
    }
  };
  walk(story, 0);
  return { comments, text: lines.join('\n') };
};

// Keep a slide only if every quote is word for word in the comment it names (and, for
// "Nobody answered", that comment got no replies). Returns the slides as stored in D1.
export const verify = (slides, comments) => slides.flatMap((s) => {
  if (!KINDS.includes(s.kind) || !s.title?.trim() || !s.body?.trim() || !s.quotes?.length) return [];
  const ok = s.quotes.every((q) => {
    const c = comments.get(q.comment_id);
    return c && norm(q.text).length >= 12 && norm(c.text).includes(norm(q.text)) && (s.kind !== 'Nobody answered' || c.replies === 0);
  });
  if (!ok) return [];
  const sources = s.quotes.map((q) => ({ id: q.comment_id, by: comments.get(q.comment_id).by, quote: q.text }));
  const by = NAMED.has(s.kind) ? [...new Set(sources.map((x) => x.by))].join(' · ') : undefined;
  return [{ kind: s.kind, title: s.title.trim(), body: s.body.trim(), by, sources }];
}).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
