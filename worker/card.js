// A teardown as HTML, for the page the Worker sends: the same markup as TeardownCard (src/components/Dissected.jsx), which draws
// over it once the app has loaded. A test compares the two (src/components.test.js), so change them together. The dots need the
// screen's width, so only the app draws them.
import { ago, color, domainOf, esc, httpUrl } from '../src/hn.js';
import { excerpt, pieces } from '../src/map.js';

const icon = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
const UP = icon('M12 3.5 20 12h-4.5v7.5h-7V12H4z');
const BUBBLE = icon('M12 20.5a8.5 8.5 0 1 0-7.4-4.3L3.5 20.5l4.4-1.1a8.5 8.5 0 0 0 4.1 1.1z');
const SHARE = icon('M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z');
const DOWN = icon('M6 9.5l6 6 6-6');
const X = '<svg class="ico x-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>';
const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ','); // not toLocaleString: its first call costs ~7 ms of the 10 ms of CPU a request gets

const marked = (text, hl) => pieces(text, hl).map(([t, on]) => (on ? `<mark>${esc(t)}</mark>` : esc(t))).join('');

const say = (c, story) => `<a class="dm-say" href="/item/${story}#c${c.id}"><span class="av" style="background:${color(c.by)}" aria-hidden="true">${esc((c.by || '?')[0].toUpperCase())}</span><span class="dm-bub">`
  + `<span class="dm-who">${esc(c.by)}<span>${ago(c.time)}</span></span><p class="dm-full">${marked(excerpt(c.text, c.hl), c.hl)}</p><p class="dm-run">${marked(c.text, c.hl)}</p>`
  + `<span class="dm-go">${BUBBLE}${c.replies > 0 ? c.replies : ''}<span class="w">${c.replies === 1 ? 'reply' : c.replies ? 'replies' : 'Open comment'}</span></span></span></a>`;

const part = (p, i, d) => `<div class="dm-it${i ? '' : ' dm-on'}"><button type="button" class="dm-row" aria-expanded="${!i}" aria-controls="dm-${d.id}-${i}">`
  + `<span class="dm-size" style="--s:${Math.round(6 + 18 * Math.sqrt(p.n / d.map.parts[0].n))}px"></span><b>${esc(p.label)}</b><span class="dm-n" aria-label="${p.n} comments">${BUBBLE}<i>${p.n}</i></span>`
  + `<span class="dm-ch">${DOWN}</span><span class="dm-of">${i + 1}/${d.map.parts.length}</span></button>`
  + `<div class="dm-bd" id="dm-${d.id}-${i}"><div><div class="dm-talk">${p.ex.map((c) => say(c, d.id)).join('')}</div></div></div></div>`;

// inFeed: the age links to the teardown's own page.
export const cardOf = (d, inFeed) => {
  const { about, total, parts, by, time } = d.map;
  const dom = domainOf(d.url || '');
  const kind = /^(Ask|Show|Tell|Launch) HN:/.exec(d.title)?.[0] || '';
  const words = d.title.slice(kind.length).trim().split(' ');
  const tweet = `https://x.com/intent/tweet?text=${encodeURIComponent(`${d.title} — Dissected on HNPeek`)}&url=${encodeURIComponent(`https://hnpeek.com/dissected/${d.id}?via=share`)}`;
  return `<article class="dpost"><div class="dm"><h2><a href="/item/${d.id}">${kind && `<i>${kind} </i>`}${esc(words.slice(0, -1).join(' '))} <span class="dm-last">${esc(words.at(-1))}<span class="ai" title="AI picked and named these arguments">AI</span></span></a></h2>`
    + `<div class="dm-by">${dom && `<a class="pill"${httpUrl(d.url) ? ` href="${esc(d.url)}"` : ''} target="_blank" rel="noopener">${esc(dom)}</a>`}${by ? `<b>${esc(by)}</b>` : ''}${!time ? '' : inFeed ? `<a class="dm-link" href="/dissected/${d.id}" aria-label="${ago(time)}, open this map on its own page">${ago(time)}</a>` : `<span>${ago(time)}</span>`}</div>`
    + `<p class="dm-about">${esc(about)}</p><div class="dm-map"><div class="dm-dots" style="height:236px"></div><small>${num(total)} comments, one dot each</small></div>`
    + `<div class="dm-ls">${parts.map((p, i) => part(p, i, d)).join('')}</div>`
    + `<div class="dm-end"><span class="act pts" title="Points">${UP}<span class="num">${num(d.points)}</span></span><button type="button" class="act" aria-label="${num(total)} comments">${BUBBLE}<span class="num">${num(total)}</span></button>`
    + `<button type="button" class="act dx-share" aria-label="Copy Dissected link" data-tip="Copy Dissected link">${SHARE}</button><a class="act dx-x" href="${esc(tweet)}" target="_blank" rel="noopener" aria-label="Share on X" data-tip="Share on X">${X}</a>`
    + `<a class="dm-main" href="/item/${d.id}">${BUBBLE}Read the thread</a></div></div></article>`;
};

// The Dissected feed: the newest teardowns, as GET /api/dissected gives them.
export const feedOf = ({ items, next }) => items.map((d) => cardOf(d, true)).join('') + (next ? '<div class="more"><button type="button" class="btn">Load more teardowns</button></div>' : '');
