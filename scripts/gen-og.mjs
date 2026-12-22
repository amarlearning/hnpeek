// Generates 1200x630 PNG Open Graph cards into dist/og/dissected/<id>.png at build/deploy time.
// Zero Worker CPU cost, zero binary PNGs committed to git.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = process.env.OG_API || 'https://hnpeek.com/api/dissected';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'og', 'dissected');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Greedy word-wrap capped to `maxLines`, adding an ellipsis on overflow.
export const wrap = (text, maxChars, maxLines) => {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:!?\s]+$/, '') + '…';
        return lines;
      }
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:!?\s]+$/, '') + '…';
  }
  return lines;
};

export const renderOgSvg = (d) => {
  const title = String(d.title || 'HNPeek Dissected');
  const titleSize = title.length > 68 ? 50 : title.length > 42 ? 58 : 66;
  const titleChars = titleSize === 66 ? 26 : titleSize === 58 ? 31 : 36;
  const titleLines = wrap(title, titleChars, 3);
  const titleLH = Math.round(titleSize * 1.12);
  const titleTop = titleLines.length === 1 ? 265 : titleLines.length === 2 ? 235 : 205;

  const firstBody = d.slides?.[0]?.body || '';
  const subLines = firstBody ? wrap(firstBody, 62, 2) : [];
  const subTop = titleTop + titleLines.length * titleLH + 28;
  const parts = Array.isArray(d.slides) ? d.slides.length : 0;
  const pts = d.points ?? 0;
  const coms = d.comments ?? 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#121211" fill-opacity="0.085"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#FF6600"/>
  <rect width="1200" height="630" fill="url(#dots)"/>

  <!-- Top bar: brand mark + Dissected AI badge -->
  <g transform="translate(68, 56)">
    <rect width="46" height="46" rx="12" fill="#121211"/>
    <circle cx="15.5" cy="24.5" r="7.4" fill="#FFFFFF"/>
    <circle cx="30.5" cy="24.5" r="7.4" fill="#FFFFFF"/>
    <circle cx="18.6" cy="25.3" r="3.6" fill="#121211"/>
    <circle cx="33.6" cy="25.3" r="3.6" fill="#121211"/>
    <text x="62" y="33" font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif" font-size="28" font-weight="700" fill="#121211" letter-spacing="-0.5">HNPeek</text>
  </g>

  <g transform="translate(926, 58)">
    <text x="0" y="31" font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="#121211">Dissected</text>
    <rect x="134" y="4" width="46" height="34" rx="10" fill="#121211"/>
    <text x="157" y="28" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#FF6600">AI</text>
  </g>

  <!-- Title -->
  <g font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif" font-size="${titleSize}" font-weight="700" fill="#121211" letter-spacing="-1.2">
    ${titleLines.map((l, i) => `<text x="68" y="${titleTop + i * titleLH}">${esc(l)}</text>`).join('\n    ')}
  </g>

  <!-- Lead summary -->
  ${subLines.length ? `<g font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif" font-size="25" font-weight="400" fill="#121211" fill-opacity="0.78">
    ${subLines.map((l, i) => `<text x="68" y="${subTop + i * 35}">${esc(l)}</text>`).join('\n    ')}
  </g>` : ''}

  <!-- Bottom rule & stats -->
  <line x1="68" y1="534" x2="1132" y2="534" stroke="#121211" stroke-opacity="0.2" stroke-width="2"/>
  <text x="68" y="578" font-family="DejaVu Sans Mono, Liberation Mono, Menlo, monospace" font-size="21" font-weight="600" fill="#121211" fill-opacity="0.78">${parts} ${parts === 1 ? 'part' : 'parts'} · quotes checked word for word</text>
  <text x="1132" y="578" text-anchor="end" font-family="DejaVu Sans Mono, Liberation Mono, Menlo, monospace" font-size="21" font-weight="600" fill="#121211" fill-opacity="0.78">▲ ${pts} · ${coms} comments · hnpeek.com</text>
</svg>`;
};

const fetchAll = async () => {
  const all = [];
  let cursor = null;
  for (let page = 0; page < 10; page++) {
    const u = cursor ? `${API}?before=${cursor}` : API;
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`HTTP ${r.status} from ${u}`);
    const { items = [], next } = await r.json();
    all.push(...items);
    if (!next || !items.length) break;
    cursor = next;
  }
  return all;
};

const main = async () => {
  const { Resvg } = await import('@resvg/resvg-js');
  let items = [];
  try {
    items = await fetchAll();
  } catch (e) {
    console.warn(`[gen-og] Skipping OG generation (${e.message})`);
    return;
  }
  if (!items.length) return console.log('[gen-og] No teardowns found.');
  await mkdir(OUT, { recursive: true });
  for (const d of items) {
    const svg = renderOgSvg(d);
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
    await writeFile(join(OUT, `${d.id}.png`), png);
  }
  console.log(`[gen-og] Generated ${items.length} Dissected OG PNGs in dist/og/dissected/`);
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
