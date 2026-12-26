import { useEffect, useRef, useState } from 'react';
import { color } from '../hn.js';
import { still } from './ui.jsx';
import { Title, navClick } from './Post.jsx';
import Sticker, { STICKERS } from './Sticker.jsx';
import STORIES from '../rewind.json';
import { track } from '../track.js';

// Rewind's Classics as an old chest of drawers: one drawer a year, all on one screen, one open at a time.
// src/rewind.json: threads picked by hand (counts as of 2026-12-21), each with one of its comments, word for word.
const yearOf = (s) => new Date(s.time * 1000).getUTCFullYear();
export const YEARS = [...new Set(STORIES.map(yearOf))].map((y) => {
  const list = STORIES.filter((s) => yearOf(s) === y);
  return { y, list, sticker: list.find((s) => STICKERS[s.id])?.id };
});

// The rows: [height, ...widths], each row's widths adding up to 60. No two rows line up. A new year needs a drawer in both (tested).
export const DESK = [[92, 15, 19, 11, 15], [116, 25, 15, 20], [84, 11, 14, 11, 13, 11], [112, 18, 12, 14, 16], [96, 15, 18, 15, 12]];
export const PHONE = [[62, 19, 24, 17], [74, 24, 17, 19], [62, 17, 24, 19], [72, 33, 27], [62, 19, 17, 24], [70, 24, 19, 17], [62, 17, 19, 24]];
const fit = (rows) => rows.flatMap(([h, ...widths]) => widths.map((w) => [w, h]));
const [desk, phone] = [fit(DESK), fit(PHONE)];
const LOOKS = ['paper', 'sand', 'orange', 'paper', 'char', 'paper', 'peach', 'sand', 'paper', 'peach', 'char', 'paper', 'orange', 'paper', 'sand', 'char', 'paper', 'peach', 'sand', 'paper'];
const PAPERS = [2, 7, 12, 18]; // drawers with paper sticking out

const n = (x) => x.toLocaleString('en');
let last = null; // the open year, so Back from a thread finds its drawer open

const Lamp = () => <svg className="cab-lamp" viewBox="0 0 70 90"><path d="M18 88h30M33 86 20 50l24-26" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M37 13 64 33 44 45 27 27z" fill="#FF6600" strokeLinejoin="round" stroke="#FF6600" strokeWidth="4" /><circle cx="20" cy="50" r="4" fill="currentColor" /></svg>;
const Computer = () => <svg className="cab-crt" viewBox="0 0 120 96"><path d="M28 82h64l8 12H20z" fill="#C9BD9F" /><rect x="8" y="2" width="104" height="82" rx="11" fill="#E6DCC3" /><rect x="18" y="11" width="84" height="58" rx="7" fill="#F6F6EF" /><path d="M25 11h70a7 7 0 0 1 7 7v3H18v-3a7 7 0 0 1 7-7z" fill="#FF6600" />{[45, 75].map((x) => <g key={x}><circle cx={x} cy="45" r="14.5" fill="#fff" stroke="#121211" strokeWidth="2" /><circle className="cab-pup" cx={x} cy="45" r="6.5" fill="#121211" /></g>)}<circle cx="99" cy="76.5" r="2.6" fill="#FF6600" /><path d="M20 76.500h26" stroke="#B9AC8A" strokeWidth="3" strokeLinecap="round" /></svg>;
const Mug = () => <svg className="cab-mug" viewBox="0 0 44 40"><path d="M32 13h4a6.5 6.5 0 0 1 0 15h-4" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M4 6h29v26a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="currentColor" /><path d="M18.5 14l7 13h-14z" fill="#FF6600" /></svg>;
const Plant = () => <svg className="cab-plant" viewBox="0 0 60 80"><path d="M30 54C28 34 30 18 34 4c6 16 6 34-1 50zM29 54C24 40 16 30 5 25c2 15 11 26 23 30zM32 54c4-13 12-21 23-25-1 15-9 24-21 27z" fill="#4C7A5C" /><path d="M13 52h34l-4 27H17z" fill="#B7532A" /><path d="M11 50h38v7H11z" fill="#CC6A3C" /></svg>;

const Thread = ({ s, k, open, read }) => {
  const { id, by, text } = s.quote;
  return (
    <li className="cl" style={{ '--k': k }}>
      <svg className="cl-up" viewBox="0 0 12 10" aria-hidden="true"><path d="M6 0l6 10H0z" /></svg>
      <div>
        <Title s={s} onOpen={() => open(s.id)} read={read} />
        <p className="cl-meta"><span>{n(s.score)} points by <b>{s.by}</b></span> <a href={`/item/${s.id}`} onClick={navClick(() => open(s.id))}>{n(s.descendants)} comments</a></p>
      </div>
      <Sticker id={s.id} />
      <a className="cl-say" href={`/item/${s.id}#c${id}`} onClick={navClick(() => open(s.id, id))}>
        <i className="av sm" style={{ background: color(by) }} aria-hidden="true">{by.replace(/^_+/, '')[0].toUpperCase()}</i>
        <span><b>{by}</b>{text}</span>
      </a>
    </li>
  );
};

export default function Cabinet({ open, read }) {
  const [year, setYear] = useState(last);
  const box = useRef(null);
  const was = useRef(year);
  const drawer = (y) => box.current.querySelector(`[data-y='${y}']`);
  const pull = (y) => { last = y === year ? null : y; if (last) track('Rewind year opened', { year: String(y) }); setYear(last); };
  // Once it has slid open (and the one before it shut), bring the drawer up under the top bar if its threads run off the screen.
  useEffect(() => {
    if (!year || year === was.current) { was.current = year; return; }
    was.current = year;
    let live = true;
    const tray = drawer(year).nextSibling;
    Promise.allSettled(tray.getAnimations().map((a) => a.finished)).then(() => {
      if (!live) return;
      const top = drawer(year).getBoundingClientRect().top, end = tray.getBoundingClientRect().bottom;
      const bar = Math.max(...['.bar', '.rw-top', '.tm-head'].map((q) => document.querySelector(q)).filter((e) => getComputedStyle(e).position !== 'fixed').map((e) => e.getBoundingClientRect().bottom)) + 10, // not the faces when they stand at the side
        dock = matchMedia('(max-width: 700px)').matches ? 90 : 0;
      if (end > innerHeight - dock || top < bar) scrollBy({ top: top - bar, behavior: still() ? 'auto' : 'smooth' });
    });
    return () => { live = false; };
  }, [year]);
  useEffect(() => { // Esc shuts the open drawer (the next Esc leaves the page), the arrows go a year on or back
    if (!year) return;
    const keys = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, select, textarea') || document.querySelector('.mm-pop:not([hidden]), .keys')) return;
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], next = step && YEARS[YEARS.findIndex((d) => d.y === year) + step]?.y;
      if (e.key !== 'Escape' && !next) return;
      e.stopPropagation(); // App's own Esc
      pull(next || year);
      if (box.current.contains(document.activeElement)) drawer(next || year).focus({ preventScroll: true });
    };
    addEventListener('keydown', keys, true);
    return () => removeEventListener('keydown', keys, true);
  }, [year]);
  return (
    <div className="room">
      <div className="cab-top" aria-hidden="true"><Lamp /><Computer /><Mug /><Plant /></div>
      <div className="cab" ref={box}>
        {YEARS.flatMap(({ y, list, sticker }, i) => {
          const [w, h] = desk[i], [pw, ph] = phone[i];
          return [
            <button key={y} type="button" className="dr" data-y={y} data-look={LOOKS[i % LOOKS.length]} data-small={w < 13 || undefined} data-paper={PAPERS.includes(i) || undefined}
              style={{ '--w': w, '--h': h, '--pw': pw, '--ph': `${ph}px` }} aria-label={`${y}, ${list.length} threads`} aria-expanded={year === y} aria-controls={`y${y}`} onClick={() => pull(y)}>
              <svg className="dr-eyes" viewBox="0 0 48 24" aria-hidden="true">{[13, 35].map((x) => <g key={x}><circle cx={x} cy="12" r="10" fill="#fff" /><circle cx={x + 1} cy="9" r="4.8" fill="#121211" /></g>)}</svg>
              <span className="dr-front"><span className="dr-year">{y}</span><i className="dr-pull" data-kind={i * 3 % 4} /><Sticker id={sticker} /></span>
            </button>,
            <div key={`t${y}`} id={`y${y}`} className="tray" data-open={year === y || undefined}>
              <ol aria-label={`${y}`}>{list.map((s, k) => <Thread key={s.id} s={s} k={k} open={(id, focus) => open(id, focus, y)} read={read.has(s.id)} />)}</ol>
            </div>,
          ];
        })}
      </div>
      <div className="cab-legs" aria-hidden="true"><i /><i /></div>
    </div>
  );
}
