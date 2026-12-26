import { useEffect, useRef, useState } from 'react';
import { Icon, Eyes, CLOSE } from './ui.jsx';
import { track } from '../track.js';

// A pill in the corner of the feeds pointing at one part of HN Rewind, so more people find it. After 20 s there, for 20 s,
// each at most once; parts the reader has already opened are skipped. A click means they like it: the next comes once they
// are back on a feed. × or no answer: not again this visit (sessionStorage.nudged), and never within 5 minutes, as a new
// tab counts as a visit. localStorage.nudges: { seen: [tabs], at: when the last one was shown or closed, 0 after a click }.
export const NUDGES = [
  ['predictions', 'ahead', 'Was HN right?', 'Try the predictions game'],
  ['classics', 'back', 'Dropbox’s first post, 2007', 'Open the drawers'],
  ['gems', 'shiny', 'Too good to lose', 'Read forgotten gems'],
];
const WAIT = 20, SOON = 5 * 60e3, VISIT = 6 * 3600e3; // a window left open for hours counts as a new visit

const saved = () => { try { return { seen: [], at: 0, ...JSON.parse(localStorage.nudges || '{}') }; } catch { return { seen: [], at: 0 }; } };
export const markSeen = (keys, at = saved().at) => { localStorage.nudges = JSON.stringify({ seen: [...new Set([...saved().seen, ...keys])], at }); };
export const nextNudge = ({ seen, at }, now, held) => (now - at < (held ? VISIT : SOON) ? undefined : NUDGES.find(([k]) => !seen.includes(k)));

// on: a feed is showing. Never on Rewind itself.
export default function Nudge({ on, onOpen }) {
  const [nudge, setNudge] = useState(null);
  const box = useRef(null);
  const n = useRef(0); // seconds on the feeds, threads read in between don't reset it

  useEffect(() => {
    if (!on) return setNudge(null);
    if (nudge) return;
    const t = setInterval(() => {
      if (document.hidden || ++n.current < WAIT || document.querySelector('.hint, .pull')) return; // one pointer at a time
      const next = nextNudge(saved(), Date.now(), sessionStorage.nudged);
      if (!next) return;
      markSeen([next[0]], Date.now());
      sessionStorage.nudged = '1';
      n.current = 0;
      setNudge(next);
      track('Nudge shown', { to: next[0] });
    }, 1000);
    return () => clearInterval(t);
  }, [on, nudge]);

  useEffect(() => {
    if (!nudge) return;
    let n = 0;
    const t = setInterval(() => { if (!document.hidden && !box.current?.matches(':hover, :focus-within') && ++n >= WAIT) setNudge(null); }, 1000);
    return () => clearInterval(t);
  }, [nudge]);

  if (!nudge) return null;
  const [key, mood, small, text] = nudge;
  const answer = (liked) => { markSeen([], liked ? 0 : Date.now()); if (liked) sessionStorage.removeItem('nudged'); setNudge(null); };
  return (
    <div className="getapp nudge" role="region" aria-label="From HN Rewind" ref={box}>
      <span className="getapp-peek"><Eyes mood={mood} /></span>
      <button type="button" className="getapp-go" onClick={() => { track('Nudge opened', { to: key }); answer(true); onOpen(key === 'classics' ? '/rewind' : `/rewind/${key}`); }}>
        <span><small>{small}</small>{text}</span><span className="getapp-ic"><Icon d="M5 12h14M13 6l6 6-6 6" /></span>
      </button>
      <button type="button" className="getapp-x" aria-label="Close" onClick={() => answer(false)}><Icon d={CLOSE} /></button>
    </div>
  );
}
