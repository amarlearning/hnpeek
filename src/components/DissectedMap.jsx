import { useLayoutEffect, useRef, useState } from 'react';
import { ago, domainOf, httpUrl } from '../hn.js';
import { excerpt, layout, pieces, rings, shareLines } from '../map.js';
import { AiBadge, Avatar, BUBBLE, Icon } from './ui.jsx';
import { track } from '../track.js';

const DOWN = 'M6 9.5l6 6 6-6';
const LINE = 22; // a comment line on phones, matches .dm-run
const num = (n) => n.toLocaleString('en-US');
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

// Label widths, measured in the page's font.
let pen;
const wide = (t) => {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = `600 13.5px ${getComputedStyle(document.documentElement).getPropertyValue('--sans')}`;
  return pen.measureText(t).width + 28;
};

const Marked = ({ text, hl }) => pieces(text, hl).map(([t, on], i) => (on ? <mark key={i}>{t}</mark> : t));

// One person's comment. All of it opens that comment in its thread. Computers show an excerpt; phones run the text on, cut by lines.
const Say = ({ c, story, open }) => (
  <a className="dm-say" href={`/item/${story}#c${c.id}`} onClick={open(c.id)}>
    <Avatar name={c.by} />
    <span className="dm-bub">
      <span className="dm-who">{c.by}<span>{ago(c.time)}</span></span>
      <p className="dm-full"><Marked text={excerpt(c.text, c.hl)} hl={c.hl} /></p>
      <p className="dm-run"><Marked text={c.text} hl={c.hl} /></p>
      <span className="dm-go"><Icon d={BUBBLE} />{c.replies > 0 && c.replies}<span className="w">{c.replies === 1 ? 'reply' : c.replies ? 'replies' : 'Open comment'}</span></span>
    </span>
  </a>
);

// A teardown as a map: every comment is a dot, every conversation a cluster, and the arguments picked from it are named.
// Computers list the arguments and open one in place; phones swipe them as cards, and the orange on the map follows.
export default function DissectedMap({ d, s, onOpen, onItem, children }) {
  const { about, total, rest, parts } = d.map;
  const box = useRef(null);
  const list = useRef(null);
  const rows = () => [...list.current.children];
  const [sel, setSel] = useState(0);
  const [hov, setHov] = useState(-1);
  const [map, setMap] = useState(null); // the drawn map: layout() plus W and big
  const stops = useRef([]); // phones: the scroll position of each card
  const big = map?.big ?? true;

  useLayoutEffect(() => {
    let was = 0;
    const draw = () => {
      const width = box.current.clientWidth;
      if (!width || width === was) return;
      was = width;
      const isBig = width > 560; // the container query in style.css
      const W = box.current.querySelector('.dm-dots').clientWidth;
      const named = parts.map((p, i) => ({ i, n: p.n, w: isBig ? wide(p.label) : 0 }));
      setMap({ W, big: isBig, ...layout({ named, rest, W, H: isBig ? 460 : 236, big: isBig }) });
      if (!isBig) setSel((x) => Math.max(x, 0));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(box.current);
    let live = true;
    document.fonts?.ready.then(() => { if (live) { was = 0; draw(); } });
    return () => { live = false; ro.disconnect(); };
  }, [d]);

  // Phones: every card holds the same number of comment lines, so all cards are one height and nothing moves while swiping.
  useLayoutEffect(() => {
    if (!map || map.big) return;
    const lines = list.current.clientWidth < 350 ? 13 : 11;
    const cards = rows();
    cards.forEach((card) => {
      const ps = [...card.querySelectorAll('.dm-run')];
      const has = ps.map((p) => { p.style.height = ''; return Math.round(p.offsetHeight / LINE); });
      shareLines(has, lines).forEach((n, k) => { ps[k].style.height = `${n * LINE}px`; ps[k].classList.toggle('cut', has[k] > n); });
    });
    const max = list.current.scrollWidth - list.current.clientWidth;
    stops.current = cards.map((c) => Math.min(c.offsetLeft - cards[0].offsetLeft, max));
    list.current.scrollTo({ left: stops.current[sel] ?? 0, behavior: 'instant' });
  }, [map]);

  const counted = useRef(false); // one event per teardown, however many arguments are opened
  const sawArgument = () => { if (!counted.current) track('Argument opened'); counted.current = true; };
  const onScroll = (e) => { // phones: the card nearest the start is the open one
    if (big || !stops.current.length) return;
    const x = e.currentTarget.scrollLeft;
    const near = stops.current.reduce((m, at, k, all) => (Math.abs(at - x) < Math.abs(all[m] - x) ? k : m), 0);
    if (near !== sel) sawArgument();
    setSel(near);
  };

  const pick = (i, fromMap) => {
    if (!big) return list.current.scrollTo({ left: stops.current[i], behavior: calm() });
    const row = rows()[i];
    if (sel !== i) sawArgument();
    setSel(!fromMap && sel === i ? -1 : i);
    if (fromMap) {
      setTimeout(() => {
        const r = row.getBoundingClientRect();
        if (r.bottom > innerHeight) scrollBy({ top: Math.min(r.bottom - innerHeight + 16, r.top - 80), behavior: calm() });
      }, 320);
      return;
    }
    // The clicked row stays where it is while the one above it closes.
    const y = row.getBoundingClientRect().top;
    const t0 = performance.now();
    const hold = () => {
      scrollBy({ top: row.getBoundingClientRect().top - y, behavior: 'instant' });
      if (performance.now() - t0 < 360) requestAnimationFrame(hold);
    };
    requestAnimationFrame(hold);
  };

  // Links stay real links: a new tab with Cmd/Ctrl, inside HNPeek otherwise.
  const open = (comment) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    track('Teardown thread opened', { from: comment ? 'comment' : 'thread' });
    onOpen(d.id, comment);
  };

  const dom = domainOf(d.url || '');
  const kind = /^(Ask|Show|Tell|Launch) HN:/.exec(d.title)?.[0] || '';
  const words = d.title.slice(kind.length).trim().split(' ');
  const by = d.map.by || s?.by;
  const time = d.map.time || s?.time;

  return (
    <div className="dm" ref={box}>
      <h2>
        <a href={`/item/${d.id}`} onClick={open()}>{kind && <i>{kind} </i>}{words.slice(0, -1).join(' ')} <span className="dm-last">{words.at(-1)}<AiBadge title="AI picked and named these arguments" /></span></a>
      </h2>
      <div className="dm-by">
        {dom && <a className="pill" href={httpUrl(d.url)} target="_blank" rel="noopener">{dom}</a>}
        {by && <b>{by}</b>}{time && (onItem
          ? <a className="dm-link" href={`/dissected/${d.id}`} aria-label={`${ago(time)}, open this map on its own page`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onItem(d.id); }}>{ago(time)}</a>
          : <span>{ago(time)}</span>)}
      </div>
      <p className="dm-about">{about}</p>

      <div className="dm-map">
        <div className="dm-dots" style={map ? undefined : { height: 236 }}>
          {map && (
            <svg viewBox={`${-map.W / 2} ${map.top - 4} ${map.W} ${map.height + 8}`} height={map.height + 8} style={{ '--dot-w': `${map.dot.toFixed(2)}px` }}>
              {/* The unnamed conversations, in a few bands from the middle out. */}
              {Array.from({ length: 6 }, (_, b) => {
                const reach = Math.max(...map.clusters.map((q) => Math.hypot(q.x, q.y))) + 1;
                const path = map.clusters.filter((q) => q.i === undefined && Math.floor((Math.hypot(q.x, q.y) / reach) * 6) === b).map((q) => rings(q, map.c, 1)[0]).join('');
                return path && <path key={b} className="dm-bg" style={{ '--d': `${b * 55}ms` }} d={path} />;
              })}
              {map.clusters.filter((q) => q.i !== undefined).map((q) => {
                const at = q.y + q.r + 19;
                return (
                  <g key={q.i} className={`dm-cl${sel === q.i ? ' dm-on' : ''}${hov === q.i ? ' hov' : ''}`} style={{ '--d': `${Math.round(Math.hypot(q.x, q.y) * 1.1)}ms` }}
                    role="button" tabIndex={0} aria-expanded={sel === q.i} aria-label={`${parts[q.i].label}, ${q.n} comments`} onClick={() => pick(q.i, true)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(q.i, true); } }}>
                    <circle className="hit" cx={q.x} cy={q.y} r={Math.max(22, q.r + 3)} />
                    {rings(q, map.c).map((p, k) => <path key={k} style={{ '--k': k }} d={p} />)}
                    {q.w > 0 && <rect x={q.x - q.w / 2} y={at - 14} width={q.w} height="28" rx="14" />}
                    {q.w > 0 && <text x={q.x} y={at + 4.8} textAnchor="middle">{parts[q.i].label}</text>}
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        <small>{num(total)} comments, one dot each</small>
      </div>

      <div className="dm-ls" ref={list} onScroll={onScroll}>
        {parts.map((p, i) => (
          <div key={p.ex[0].id} className={`dm-it${sel === i ? ' dm-on' : ''}`}>
            <button type="button" className="dm-row" aria-expanded={sel === i} aria-controls={`dm-${d.id}-${i}`} onClick={() => pick(i)}
              onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(-1)}>
              <span className="dm-size" style={{ '--s': `${Math.round(6 + 18 * Math.sqrt(p.n / parts[0].n))}px` }} />
              <b>{p.label}</b>
              <span className="dm-n" aria-label={`${p.n} comments`}><Icon d={BUBBLE} /><i>{p.n}</i></span>
              <span className="dm-ch"><Icon d={DOWN} /></span>
              <span className="dm-of">{i + 1}/{parts.length}</span>
            </button>
            <div className="dm-bd" id={`dm-${d.id}-${i}`}><div><div className="dm-talk">
              {p.ex.map((c) => <Say key={c.id} c={c} story={d.id} open={open} />)}
            </div></div></div>
          </div>
        ))}
      </div>

      <div className="dm-end">
        {children}
        <a className="dm-main" href={`/item/${d.id}`} onClick={open()}><Icon d={BUBBLE} />Read the thread</a>
      </div>
    </div>
  );
}
