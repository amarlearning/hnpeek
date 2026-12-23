// Pure helpers for the Dissected map (components/DissectedMap.jsx): where the dots go, and how much of a comment shows.

// Up to about `max` letters, ending on a sentence where possible and never before the last marked words.
export const excerpt = (text, hl = [], max = 420) => {
  if (text.length <= max + 80) return text;
  const need = Math.max(0, ...hl.map((h) => text.indexOf(h) + h.length));
  const ends = [...text.matchAll(/[.!?]["”)]?(?= )/g)].map((m) => m.index + m[0].length).filter((e) => e >= need);
  const end = ends.filter((e) => e <= max && e >= max / 2).at(-1) ?? ends.find((e) => e <= max + 160);
  const at = end ?? text.lastIndexOf(' ', Math.max(max, need + 1));
  return `${text.slice(0, at).replace(/ …$/, '')} …`;
};

// Text cut into [words, marked?] pieces around the marked words.
export const pieces = (text, hl = []) => hl.reduce((out, h) => out.flatMap(([t, on]) => {
  const at = on ? -1 : t.indexOf(h);
  return at < 0 ? [[t, on]] : [[t.slice(0, at), false], [h, true], [t.slice(at + h.length), false]].filter(([x]) => x);
}), [[text, false]]);

// Two comments share a fixed number of lines: half each, and a short one leaves its spare lines to the other.
export const shareLines = ([a, b], total) => {
  if (b === undefined) return [total];
  const first = Math.min(a, total - Math.min(b, Math.floor(total / 2)));
  return [first, total - first];
};

const TURN = 2.39996; // the golden angle: a sunflower spiral, for the clusters and for the dots inside one
const LABEL = 28;     // label height; it hangs 5px under its cluster

const clash = (a, b) => {
  const pill = (c, q) => {
    const dx = Math.max(Math.abs(c.x - q.x) - q.w / 2 - 6, 0);
    const dy = Math.max(Math.abs(c.y - q.y - q.r - 19) - 21, 0);
    return dx * dx + dy * dy < c.r * c.r;
  };
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2 || (a.w && pill(b, a)) || (b.w && pill(a, b))
    || (a.w && b.w && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 8 && Math.abs(a.y + a.r - b.y - b.r) < LABEL + 12);
};

// Named clusters go first, each with its label (w wide, 0 for none) under it; every other one finds room around them.
const place = (items, W, c, wide) => {
  const out = [];
  let from = 0;
  let last = 0;
  for (const it of items) {
    const r = c * Math.sqrt(it.n) + c * 0.75;
    const half = Math.max(r, it.w / 2);
    if (it.w || it.n !== last) from = 0; // same size as the one before: everything closer in is taken already
    last = it.w ? 0 : it.n;
    for (let k = from; k < 40000; k++) {
      const d = 0.57 * Math.sqrt(k) * c;
      const b = { ...it, x: Math.cos(k * TURN) * d * wide, y: Math.sin(k * TURN) * d, r };
      if (Math.abs(b.x) + half > W / 2 || out.some((o) => clash(o, b))) continue;
      out.push(b);
      from = k + 1;
      break;
    }
  }
  return out;
};

// Conversation sizes -> { c, dot, top, height, clusters }. Shrinks the dots until the whole map is at most H tall.
export const layout = ({ named, rest, W, H, big }) => {
  const items = [...named, ...rest.map((n) => ({ n, w: 0 }))];
  const area = items.reduce((s, x) => s + (Math.sqrt(x.n) + 0.75) ** 2, 0);
  let c = Math.min(big ? 6.3 : 4.8, Math.sqrt((W * H * 0.95) / (Math.PI * area)));
  for (;;) {
    const clusters = place(items, W, c, big ? 1.75 : 1.3);
    const top = Math.min(...clusters.map((b) => b.y - b.r));
    const height = Math.max(...clusters.map((b) => b.y + b.r + (b.w ? 36 : 0))) - top;
    if ((height <= H && clusters.length === items.length) || c < 1.2) return { c, dot: c * 1.22, top, height, clusters };
    c *= 0.94;
  }
};

// The dots of one cluster as SVG paths, a few rings from the middle out (round line caps make the dots, so a big thread stays light).
export const rings = ({ x, y, n }, c, count = 5) => {
  const out = Array.from({ length: Math.min(count, n) }, () => '');
  for (let k = 0; k < n; k++) {
    const r = c * Math.sqrt(k + 0.3);
    out[Math.floor((Math.sqrt(k / n)) * out.length)] += `M${(x + Math.cos(k * TURN) * r).toFixed(1)} ${(y + Math.sin(k * TURN) * r).toFixed(1)}h0`;
  }
  return out;
};
