import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { httpUrl } from '../hn.js';
import { Eyes, RowName, EASE } from './ui.jsx';
import Cabinet from './Cabinet.jsx';
import Predict from './Predict.jsx';
import { markSeen } from './Nudge.jsx';
import ARCHIVES from '../archives.json';
import { track } from '../track.js';

// /rewind (HN Rewind): hand-picked HN history in three tabs, each with its own link.
// Classics: the threads that defined HN, a drawer a year (Cabinet.jsx).
// /rewind/gems and /rewind/predictions: comments picked by hand (src/archives.json); every quote is word for word,
// every prediction outcome has a source. Edit the files by hand.
const oldest = (list) => [...list].sort((a, b) => a.year - b.year);
const GEMS = oldest(ARCHIVES.gems);
const PREDICTIONS = oldest(ARCHIVES.predictions);
const VERDICT = { 'came true': ['yes', 'Came true'], partly: ['part', 'Half true'], "didn't happen": ['no', 'Didn’t happen'] };

const LOOKS = { '': 'back', gems: 'shiny', predictions: 'ahead' };
const TABS = [['', 'Classics'], ['predictions', 'Predictions'], ['gems', 'Gems']];
// Page titles per tab, the same as PAGE_META in worker/index.js.
const TITLES = { '': 'HN Rewind · HNPeek', gems: 'Forgotten Gems · HN Rewind · HNPeek', predictions: 'Predictions · HN Rewind · HNPeek' };
const tabOf = () => location.pathname.split('/')[2] || '';
let lastGem = 0; // the gem shown, so Back from its thread finds it
const lastY = {}; // where the reader was on each tab, so Back from a thread lands in the same spot

// A forgotten gem: numbered like a reading list, the comment's own words as the hero.
const Gem = ({ p, n, open, on }) => (
  <li className="gem" data-on={on || undefined}>
    <b className="gem-year" aria-hidden="true">{p.year}</b>
    <div className="gem-top"><span className="gem-n">{String(n).padStart(2, '0')}</span><span className="gem-tag">{p.topic}</span></div>
    <blockquote className="gem-q">{p.quote}</blockquote>
    <div className="gem-foot">
      <span>{p.by} · {p.year} · on <button type="button" onClick={() => open(p.story, p.id)}>{p.title}</button></span>
      <button type="button" className="gem-go" onClick={() => open(p.story, p.id)}>Read the thread →</button>
    </div>
  </li>
);

// Computers show one gem at a time, large, with all of them listed beside it (← → too); everywhere else it's the plain list.
const Gems = ({ open }) => {
  const [at, setAt] = useState(lastGem);
  const show = (i) => { if (i !== at) track('Gem picked', { gem: String(i + 1) }); setAt(i); };
  useEffect(() => {
    lastGem = at;
    const keys = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, select, textarea')) return;
      show(Math.min(GEMS.length - 1, Math.max(0, at + step)));
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [at]);
  return (
    <div className="gems">
      <nav className="gem-nav" aria-label="All gems">
        <Eyes mood="shiny" />
        {GEMS.map((p, i) => <button key={p.id} type="button" aria-current={i === at || undefined} onClick={() => show(i)}><span>{String(i + 1).padStart(2, '0')}</span><b>{p.quote}</b><i>{p.year}</i></button>)}
      </nav>
      <ol className="ar-list">{GEMS.map((p, i) => <Gem key={p.id} p={p} n={i + 1} open={open} on={i === at} />)}</ol>
    </div>
  );
};

// A prediction: the year and the words on one half, the year it was settled and how it went on the other, in the game's
// colors (the longer sourced note is `evidence` in the data).
const Pick = ({ p, open }) => {
  const [v, label] = VERDICT[p.verdict];
  const years = p.settled - p.year;
  return (
    <li className={`ar ${v}`}>
      <div className="ar-then">
        <p className="ar-top"><b className="ar-year">{p.year}</b> <span>{p.about}</span></p>
        <blockquote>“{p.quote}”</blockquote>
        <p className="ar-by">{p.by} on <button type="button" onClick={() => open(p.story, p.id)}>{p.thread}</button></p>
      </div>
      <div className="ar-now">
        <p className="ar-top"><b className="ar-year">{p.settled}</b> <span>{years} year{years > 1 && 's'} later</span></p>
        <h3>{label}</h3>
        <p className="ar-out">
          {p.outcome}{' '}
          {p.sources.map((s) => <a key={s.url} href={httpUrl(s.url)} target="_blank" rel="noopener">{s.label} ↗</a>)}
        </p>
      </div>
    </li>
  );
};

// Switching tabs: the new page fades in. On phones the orange button glides to the new tab; elsewhere the faces rise and duck (style.css).
const glide = (page, was) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pill = page.querySelector('.rw-pill'), now = pill.getBoundingClientRect();
  if (now.width) pill.animate({ left: [`${was.left - now.left}px`, '0px'], width: [`${was.width}px`, `${now.width}px`] }, { duration: 260, easing: EASE });
  page.querySelectorAll(':scope > :not(.rw-top, .tm-head, .g), .g > :not(.tm-head)').forEach((el) => el.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 300, easing: EASE }));
};

export default function Rewind({ onOpen, read }) {
  const [tab, setTab] = useState(tabOf);
  const page = useRef(null);
  const from = useRef(null); // where things were just before a switch, and how far to scroll so the bar stays put
  useLayoutEffect(() => {
    window.scrollTo(0, Math.max(lastY[tab] || 0, from.current?.y || 0));
    if (from.current) glide(page.current, from.current.was);
    markSeen([tab || 'classics']); // no nudge toward what's been opened
  }, [tab]);
  useEffect(() => { // not with the scroll above: the page before this one resets the title after layout effects
    document.title = TITLES[tab];
    return () => { document.title = 'HNPeek'; };
  }, [tab]);
  const open = (id, focus, year) => { track('Rewind thread opened', { tab: tab || 'classics', ...(year && { year: String(year) }) }); lastY[tab] = window.scrollY; onOpen(id, focus); };
  const pick = (k) => (e) => {
    e.preventDefault();
    if (k === tab) return;
    lastY[tab] = window.scrollY;
    const top = parseFloat(getComputedStyle(document.querySelector('.rw-top')).top) || document.querySelector('.bar').offsetHeight; // where the header sticks
    const stuck = Math.max(0, page.current.getBoundingClientRect().top + window.scrollY - top);
    from.current = { was: page.current.querySelector('.rw-pill').getBoundingClientRect(), y: Math.min(window.scrollY, Math.ceil(stuck)) };
    history.replaceState(history.state, '', k ? `/rewind/${k}` : '/rewind');
    setTab(k);
  };
  return (
    <section className="tm" ref={page}>
      {/* the tabs: faces on computers and tablets, a bar at the bottom on phones, where a slim row names the open one */}
      <div className="rw-top">
        <h1 className="dx-h1">HN Rewind</h1>
        <nav className="rw-tabs" aria-label="HN Rewind sections">
          {TABS.map(([k, l]) => <a key={k} href={k ? `/rewind/${k}` : '/rewind'} aria-current={k === tab ? 'page' : undefined} onClick={pick(k)}>
            {k === tab && <i className="rw-pill" />}
            <Eyes mood={LOOKS[k]} />
            <span>{l}</span>
          </a>)}
        </nav>
      </div>
      {tab !== 'predictions' && (
        <div className="tm-head">
          <RowName name={TABS.find(([k]) => k === tab)[1]} />
        </div>
      )}
      {tab === '' ? (
        <Cabinet open={open} read={read} />
      ) : tab === 'gems' ? (
        <Gems open={open} />
      ) : (
        <Predict open={open}>{PREDICTIONS.map((p) => <Pick key={p.id} p={p} open={open} />)}</Predict>
      )}
    </section>
  );
}
