import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { domainOf, httpUrl } from '../hn.js';
import { Icon, BACK, Eyes, EASE } from './ui.jsx';
import { Title } from './Post.jsx';
import Sticker from './Sticker.jsx';
import Predict from './Predict.jsx';
import { markSeen } from './Nudge.jsx';
import STORIES from '../rewind.json';
import ARCHIVES from '../archives.json';

// /rewind (HN Rewind): hand-picked HN history in three tabs, each with its own link.
// Timeline: threads that defined HN (src/rewind.json, counts as of 2026-12-21).
// /rewind/gems and /rewind/predictions: comments picked by hand (src/archives.json); every quote is word for word,
// every prediction outcome has a source. Edit the files by hand.
const YEARS = [...new Set(STORIES.map((s) => new Date(s.time * 1000).getUTCFullYear()))];
const THIS_YEAR = new Date().getUTCFullYear();
const byYear = YEARS.map((y) => [y, STORIES.filter((s) => new Date(s.time * 1000).getUTCFullYear() === y)]);
const day = (t) => new Date(t * 1000).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const oldest = (list) => [...list].sort((a, b) => a.year - b.year);
const GEMS = oldest(ARCHIVES.gems);
const PREDICTIONS = oldest(ARCHIVES.predictions);
const VERDICT = { 'came true': ['yes', 'Came true'], partly: ['part', 'Partly'], "didn't happen": ['no', 'Didn’t happen'] };

// Tab key, label, and the one-line caption under the bar.
const LOOKS = { '': 'back', gems: 'shiny', predictions: 'ahead' };
const TABS = [
  ['', 'Classics', `The threads that defined HN, year by year since ${YEARS[0]}. Picked by hand.`],
  ['predictions', 'Predictions', 'What HN said would happen, and how it turned out. Every outcome is sourced.'],
  ['gems', 'Gems', 'Old comments still worth reading. Picked by hand; quotes are word for word.'],
];
// Page titles per tab, the same as PAGE_META in worker/index.js.
const TITLES = { '': 'HN Rewind · HNPeek', gems: 'Forgotten Gems · HN Rewind · HNPeek', predictions: 'Predictions · HN Rewind · HNPeek' };
const tabOf = () => location.pathname.split('/')[2] || '';
const lastY = {}; // where the reader was on each tab, so Back from a thread lands in the same spot

// A forgotten gem: numbered like a reading list, the comment's own words as the hero.
const Gem = ({ p, n, open }) => (
  <li className="gem">
    <div className="gem-top"><span className="gem-n">{String(n).padStart(2, '0')}</span><span className="gem-tag">{p.topic}</span></div>
    <blockquote className="gem-q">{p.quote}</blockquote>
    <div className="gem-foot">
      <span>{p.by} · {p.year} · on <button type="button" onClick={() => open(p.story, p.id)}>{p.title}</button></span>
      <button type="button" className="gem-go" onClick={() => open(p.story, p.id)}>Read the thread →</button>
    </div>
  </li>
);

// A prediction: what was said on top; then a tinted band with the strip to the year it was settled,
// a one-line outcome and its source (the longer sourced note is `evidence` in the data).
const Pick = ({ p, open }) => {
  const [v, label] = VERDICT[p.verdict];
  return (
    <li className="ar">
      <div className="ar-then">
        <blockquote className="gem-q">{p.quote}</blockquote>
        <div className="ar-by">{p.by} · on <button type="button" onClick={() => open(p.story, p.id)}>“{p.thread}”</button></div>
      </div>
      <div className="ar-now">
        <div className={`ar-span ${v}`}>
          <span>{p.year}</span>
          <i className="ar-dot" />
          <i className="ar-line"><b>{p.settled - p.year} yrs</b></i>
          <i className="ar-dot end" />
          <span className="ar-end">{p.settled} · {label}</span>
        </div>
        <p className="ar-out">
          {p.outcome}{' '}
          {p.sources.map((s) => <a key={s.url} href={httpUrl(s.url)} target="_blank" rel="noopener">{s.label} ↗</a>)}
        </p>
      </div>
    </li>
  );
};

// Switching tabs: the white button glides to the new tab with the eyes riding on it, the words slide aside, the list fades in.
const spots = (page) => Object.fromEntries([...page.querySelectorAll('[data-glide]')].map((el) => [el.dataset.glide, el.getBoundingClientRect()]));
const glide = (page, was) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const now = spots(page);
  page.querySelectorAll('[data-glide]').forEach((el) => {
    const k = el.dataset.glide, dx = was[k].left - now[k].left;
    el.animate(k === 'pill' ? { left: [`${dx}px`, '0px'], width: [`${was[k].width}px`, `${now[k].width}px`] } : { transform: [`translateX(${dx}px)`, 'none'] }, { duration: 400, easing: EASE });
  });
  [...page.children].slice(1).forEach((el) => el.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 350, easing: EASE }));
};

export default function Rewind({ onBack, onOpen, read }) {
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
  const caption = TABS.find(([k]) => k === tab)[2];
  const open = (id, focus) => { lastY[tab] = window.scrollY; onOpen(id, focus); };
  const pick = (k) => (e) => {
    e.preventDefault();
    if (k === tab) return;
    lastY[tab] = window.scrollY;
    const stuck = page.current.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(page.current.firstElementChild).top);
    from.current = { was: spots(page.current), y: Math.min(window.scrollY, Math.ceil(stuck)) };
    history.replaceState(history.state, '', k ? `/rewind/${k}` : '/rewind');
    setTab(k);
  };
  const jump = (y) => {
    const el = document.getElementById(`y${y}`);
    if (!el) return;
    const bar = document.querySelector('.tm-years') || document.querySelector('.rw-top');
    const offset = (bar?.getBoundingClientRect().bottom ?? 60) + 8;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - offset, behavior: 'smooth' });
  };
  return (
    <section className="tm" ref={page}>
      {/* one bar: back, title, tabs; then a one-line caption and sticky year bar on Timeline */}
      <div className="disc-top rw-top">
        <button type="button" className="x" aria-label="Back" onClick={() => { delete lastY[tab]; onBack(); }}><Icon d={BACK} /></button>
        <h1>HN Rewind</h1>
        <nav className="rw-tabs" aria-label="HN Rewind sections">
          {TABS.map(([k, l]) => <a key={k} href={k ? `/rewind/${k}` : '/rewind'} aria-current={k === tab ? 'page' : undefined} onClick={pick(k)}>
            {k === tab && <><i className="rw-pill" data-glide="pill" /><Eyes mood={LOOKS[k]} /></>}
            <span data-glide={l}>{l}</span>
          </a>)}
        </nav>
      </div>
      {tab !== 'predictions' && <div className="tm-head"><p>{caption}</p></div>}
      {tab === '' && (
        <nav className="tm-years" aria-label="Jump to a year">
          {YEARS.map((y) => <button key={y} type="button" onClick={() => jump(y)}>{y === THIS_YEAR ? `${y} · so far` : y}</button>)}
        </nav>
      )}
      {tab === '' ? (
        <ol className="tm-list">
          {byYear.map(([y, list]) => (
            <li key={y} id={`y${y}`} className="tm-year">
              <h2>{y}<span>{y === THIS_YEAR ? 'so far · ' : ''}{list.length} {list.length === 1 ? 'story' : 'stories'}</span></h2>
              <ol>
                {list.map((s) => {
                  const url = httpUrl(s.url);
                  return (
                    <li key={s.id} className="tm-item">
                      <Sticker id={s.id} />
                      <time className="tm-day" dateTime={new Date(s.time * 1000).toISOString()}>{day(s.time)}</time>
                      <div>
                        <Title s={s} onOpen={() => open(s.id)} read={read.has(s.id)} />
                        <div className="crow-meta">
                          {url && <a href={url} target="_blank" rel="noopener">{domainOf(url)}</a>}
                          <span className="pts">▲ {s.score}</span>
                          <button type="button" onClick={() => open(s.id)}>{s.descendants} {s.descendants === 1 ? 'comment' : 'comments'}</button>
                          <span>by {s.by}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      ) : tab === 'gems' ? (
        <ol className="ar-list">{GEMS.map((p, i) => <Gem key={p.id} p={p} n={i + 1} open={open} />)}</ol>
      ) : (
        <Predict caption={caption} open={open}>{PREDICTIONS.map((p) => <Pick key={p.id} p={p} open={open} />)}</Predict>
      )}
    </section>
  );
}
