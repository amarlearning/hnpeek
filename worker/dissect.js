// Pure helpers for Dissected: turn an Algolia thread into prompt text, and turn the picks into a checked map.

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

const flat = (s = '') => s.replace(/\s+/g, ' ').trim();
// Quotes are compared after evening out whitespace, curly quotes and fence()'s ‹, nothing else.
// Letter for letter, so a position in key(s) is the same position in flat(s).
const key = (s) => flat(s).replace(/‹/g, '<').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

// Flatten the tree: id -> { id, by, time, text, parent, root, n, kids }, in thread order, plus the prompt text.
// n counts the comment and everything under it; root is the top-level comment it sits under. Deleted comments don't count.
export const readThread = (story) => {
  const comments = new Map();
  const lines = [];
  const walk = (node, parent, root) => (node.children || []).reduce((sum, c) => {
    if (!c.text || !c.author) return sum + walk(c, parent, root);
    const text = toText(c.text);
    const me = { id: c.id, by: c.author, time: c.created_at_i, text, parent: parent?.id ?? null, root: root ?? c.id, n: 1, kids: [] };
    comments.set(c.id, me);
    parent?.kids.push(me);
    const line = lines.push('') - 1;
    me.n += walk(c, me, me.root);
    lines[line] = `<c id="${c.id}" by="${c.author}" ${parent ? `parent="${parent.id}"` : `under="${me.n - 1}"`}>\n${fence(text)}\n</c>`;
    return sum + me.n;
  }, 0);
  const total = walk(story, null, null);
  return { comments, total, by: story.author, time: story.created_at_i, text: lines.join('\n') };
};

const LEAD = 110; // the marked words end within this many letters, so they show in the first lines on a phone
const MAX = 900;  // letters kept per comment; phones and computers show less of it

// The part of a comment worth showing: it starts at the sentence that leads into the marked words and runs on unbroken.
export const passage = (c, quotes) => {
  const text = flat(c.text);
  const spots = quotes.map((q) => [key(text).indexOf(key(q)), key(q).length]).filter(([at, n]) => at >= 0 && n);
  const [at, n] = spots.length ? spots.reduce((a, b) => (b[0] < a[0] ? b : a)) : [0, 0];
  const starts = [0, ...[...text.slice(0, at + 1).matchAll(/[.!?]["”)]? /g)].map((m) => m.index + m[0].length)].filter((s) => s <= at);
  const near = starts.find((s) => at + n - s <= LEAD) ?? starts.at(-1);
  const clause = [...text.slice(near, at).matchAll(/[,;:] /g)].map((m) => near + m.index + 2).find((s) => at + n - s <= LEAD);
  const from = at + n - near <= LEAD || n > LEAD ? near : clause ?? at;
  const rest = text.slice(from);
  const body = rest.length <= MAX ? rest : `${rest.slice(0, rest.lastIndexOf(' ', MAX))} …`;
  return {
    id: c.id, by: c.by, time: c.time, replies: c.n - 1,
    text: (from ? '… ' : '') + body,
    hl: spots.map(([a, len]) => text.slice(a, a + len)).filter((h) => body.includes(h)),
  };
};

const holds = (c, quote) => { const q = key(quote ?? ''); return q.length >= 12 && key(c.text).includes(q); };

// The model's picks -> { comment, reply, … } worth keeping. A quote must be word for word in a real comment (models often cite
// the wrong id, so it is credited to the comment that has it) and the reply a direct reply to it. When the reply is wrong, the
// comment's biggest real one stands in, with nothing marked. A comment nobody answered is dropped.
export const checkPicks = (picks, comments) => (picks ?? []).flatMap((p) => {
  const label = p.label?.trim();
  const named = comments.get(p.comment_id);
  const c = named && holds(named, p.quote) ? named : [...comments.values()].find((x) => holds(x, p.quote));
  if (!label || label.length > 48 || !c?.kids.length) return [];
  const cited = c.kids.find((k) => k.id === p.reply_id && holds(k, p.reply_quote)) ?? c.kids.find((k) => holds(k, p.reply_quote));
  const reply = cited ?? c.kids.reduce((a, b) => (b.n > a.n ? b : a));
  return [{ label, ex: [[c.id, p.quote], cited ? [reply.id, p.reply_quote] : [reply.id]] }];
});

// Checked picks [{ label, ex: [[id, ...marked words], [reply id, ...]] }] -> what the page draws. One argument per top-level
// conversation, biggest first; `rest` holds the sizes of the others, for their dots. null when under two arguments are left.
export const mapOf = (about, picks, { comments, total, by, time }) => {
  const seen = new Set();
  const parts = picks.flatMap(({ label, ex }) => {
    const root = comments.get(ex[0][0]).root;
    if (seen.has(root)) return [];
    seen.add(root);
    return [{ label, n: comments.get(root).n, ex: ex.map(([id, ...quotes]) => passage(comments.get(id), quotes)) }];
  }).sort((a, b) => b.n - a.n).slice(0, 6);
  if (parts.length < 2 || !about?.trim()) return null;
  // Dots for the unnamed ones; six is the cap above, so a seventh argument goes back to being one of these.
  const kept = new Set(parts.map((p) => comments.get(p.ex[0].id).root));
  const rest = [...comments.values()].filter((c) => c.parent === null && !kept.has(c.id)).map((c) => c.n).sort((a, b) => b - a);
  return { about: about.trim(), by, time, total, rest, parts };
};
