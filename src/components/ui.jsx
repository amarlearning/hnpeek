import { Component } from 'react';
import { BEHIND, FRONT } from './Holiday.jsx';
import { color } from '../hn.js';
import { track } from '../track.js';

// The glide of every switch, and of replies opening. Also in style.css (.seg).
export const EASE = 'cubic-bezier(.35, .1, .15, 1)';

// One hand-drawn set: 24px grid, 1.7 stroke, round joins.
export const UP = 'M12 3.5 20 12h-4.5v7.5h-7V12H4z';
export const BUBBLE = 'M12 20.5a8.5 8.5 0 1 0-7.4-4.3L3.5 20.5l4.4-1.1a8.5 8.5 0 0 0 4.1 1.1z';
export const SOURCE = 'M5 19V9M12 19V5M19 19v-8';
export const SHARE = 'M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z';
export const LINK = 'M9.5 14.5l5-5M11 6.5l1.2-1.2a4 4 0 0 1 5.6 5.6l-1.3 1.3M13 17.5l-1.2 1.2a4 4 0 0 1-5.6-5.6l1.3-1.3';
export const OUT = 'M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4';
export const ROWS = 'M4 6h16M4 12h16M4 18h16';
export const CARDS = 'M5 4h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16h16M4 20h10';
export const BACK = 'M15 5l-7 7 7 7';
export const REPLY = 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11';
// Empty, error and offline messages share one quiet, centred box.
export const State = ({ title, children }) => <div className="state" role="status"><b>{title}</b>{children}</div>;
// Placeholder shaped like what is loading: 'card', 'row' (compact), 'op' (thread header) or 'thread'.
export const Skel = ({ kind }) => <div className={`skel skel-${kind}`} aria-hidden="true"><i /><i /><i /></div>;
// HNPeek's mark: two eyes glancing sideways on HN's orange. Same drawing as public/favicon.svg.
// look: its holiday dress, in the top bar only (Holiday.jsx).
export const Logo = ({ look }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" overflow={look && 'visible'}>
    {BEHIND[look]}
    <rect width="32" height="32" rx="8" fill="#FF6600" />
    <circle cx="10.8" cy="17" r="5.2" fill="#fff" /><circle cx="21.2" cy="17" r="5.2" fill="#fff" />
    <circle cx="13" cy="17.6" r="2.5" fill="#121211" /><circle cx="23.4" cy="17.6" r="2.5" fill="#121211" />
    {FRONT[look]}
  </svg>
);
// HN Rewind's googly eyes, looking back and rolling backwards (motion in style.css).
export const RewindEyes = () => (
  <svg className="ico rw-eyes" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="6.4" cy="12" r="5.4" fill="#fff" /><circle cx="17.6" cy="12" r="5.4" fill="#fff" />
    <circle className="rw-pupil" cx="3.9" cy="12" r="2.6" fill="#121211" /><circle className="rw-pupil" cx="15.1" cy="12" r="2.6" fill="#121211" />
  </svg>
);
// The logo's eyes in other moods, for the picks and search messages: intrigued, up, mad, sly or sad. Never the logo's own glance.
const PUPILS = { intrigued: [0, .4], up: [1.2, -2.2], mad: [0, .8], sly: [-2.4, .8], sad: [0, 2.2] };
export const Face = ({ mood }) => {
  const [x, y] = PUPILS[mood], mad = mood === 'mad' ? 1.6 : 0; // mad eyes turn in
  return (
    <svg className="face" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#FF6600" />
      <circle cx="10.8" cy="17" r="5.2" fill="#fff" /><circle cx="21.2" cy="17" r="5.2" fill="#fff" />
      <circle cx={10.8 + x + mad} cy={17 + y} r="2.5" fill="#121211" /><circle cx={21.2 + x - mad} cy={17 + y} r="2.5" fill="#121211" />
      {mad > 0 && <><path d="M4 10l11 5.5V9zM28 10l-11 5.5V9z" fill="#FF6600" /><path d="M6 11l8.5 4M26 11l-8.5 4" stroke="#121211" strokeWidth="2" strokeLinecap="round" /></>}
      {mood === 'intrigued' && <path d="M6.2 10.6h8.6M17 7.6q4.4-3 8.6.2" fill="none" stroke="#121211" strokeWidth="2" strokeLinecap="round" />}
      {mood === 'sly' && <><path d="M5 11h22v5H5z" fill="#FF6600" /><path d="M5.8 16h10M16.2 16h10" stroke="#121211" strokeWidth="1.6" strokeLinecap="round" /></>}
    </svg>
  );
};
// Just the eyes, small enough to sit before a word: HN Rewind's tabs. Classics look back, gems shine, predictions look ahead.
export const Eyes = ({ mood }) => {
  const [x, y] = { back: [-2.2, 0], shiny: [0, 0], ahead: [1.5, -1.7] }[mood];
  return (
    <svg className="eyes" viewBox="0 0 24 13" aria-hidden="true">
      {[6.5, 17.5].map((cx) => (
        <g key={cx} transform={`translate(${cx} 6.5)`}>
          <circle r="5.2" fill="#fff" />
          <circle cx={x} cy={y} r={mood === 'shiny' ? 3.9 : 2.5} fill="#121211" />
          {mood === 'shiny' && <><circle cx="1.3" cy="-1.4" r="1.35" fill="#fff" /><circle cx="-1.4" cy="1.5" r=".7" fill="#fff" /></>}
        </g>
      ))}
    </svg>
  );
};
export const DX = 'M5 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM19.5 8v8';
export const DOWN = 'M12 4v11M7 10.5l5 5 5-5M5 20h14';
export const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
export const CLOSE = 'M6 6l12 12M18 6L6 18';

export const Icon = ({ d }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

// GitHub's icon may not be redrawn or tinted: ink or white only.
export const GitHub = () => <svg className="gh" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>;

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
// The top bar logo's eyes look at each point in turn, then glance back.
const watch = (points, duration) => {
  const logo = document.querySelector('.mark svg');
  if (!logo) return;
  const [lx, ly] = mid(logo);
  const looks = points.map(([x, y]) => {
    const d = Math.hypot(x - lx, y - ly) || 1;
    return `translate(${(x - lx) / d * 2.6 - 2.2}px, ${(y - ly) / d * 2.6 - .6}px)`; // the logo's own glance is 2.2 right, .6 down
  });
  logo.querySelectorAll('circle:nth-of-type(n + 3)').forEach((c) => c.animate(
    { transform: ['none', looks[0], looks[1], looks[1], 'none'], offset: [0, .12, .6, .85, 1] }, { duration, easing: 'ease-in-out' }));
};
// Shows where a tap went: a copy of the button's icon arcs up to its top bar button (to: its class), which bumps.
// back: the same way in reverse, for Undo.
export const fly = (from, to, back = false) => {
  const end = document.querySelector(`.tool.${to}`);
  const icon = from?.querySelector('svg');
  if (!end || !icon || still()) return;
  const [x, y] = mid(icon);
  const [ex, ey] = mid(end);
  const box = document.createElement('span'); // the box goes across, the icon in it goes up: different easings make the arc
  box.className = `fly ${to}`;
  box.setAttribute('aria-hidden', 'true');
  Object.assign(box.style, { left: `${x - 10}px`, top: `${y - 10}px` });
  const svg = box.appendChild(icon.cloneNode(true));
  document.body.append(box);
  const time = { duration: 650, fill: 'both', direction: back ? 'reverse' : 'normal' };
  watch(back ? [[ex, ey], [x, y]] : [[x, y], [ex, ey]], 1100);
  svg.animate({ transform: ['none', `translateY(${ey - y}px)`] }, { ...time, easing: 'cubic-bezier(.3, 0, .2, 1)' });
  box.animate({ transform: ['none', `translateX(${ex - x}px)`] }, { ...time, easing: 'cubic-bezier(.6, 0, .7, 1)' }).onfinish = () => {
    box.remove();
    if (!back) end.animate([{ transform: 'none' }, { transform: 'scale(1.22)', color: 'var(--orange)', borderColor: 'var(--orange)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  };
};
export const inView = (el) => { const r = el?.getBoundingClientRect(); return !!r && r.bottom > 0 && r.top < innerHeight; };
// Folds a story's row shut, or open from wherever it is now. A shut row stays shut until it is taken off the page.
export const fold = (el, shut, delay = 0) => {
  const now = el.offsetHeight;
  el.getAnimations().forEach((a) => a.cancel());
  el.inert = shut;
  el.style.contentVisibility = 'visible'; // a row the browser hasn't drawn yet answers with a placeholder height
  const { height, paddingTop, paddingBottom, borderBottomWidth } = getComputedStyle(el);
  const flat = { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px', opacity: 0, overflow: 'clip' };
  const full = { height, paddingTop, paddingBottom, borderBottomWidth, opacity: 1, overflow: 'clip' };
  const from = now < el.offsetHeight ? { ...flat, height: `${now}px` } : flat;
  el.style.contentVisibility = '';
  return el.animate(shut ? [full, flat] : [from, full], { duration: 350, delay, easing: EASE, fill: shut ? 'forwards' : 'backwards' });
};

// HN's vote arrows: the predictions game and the footer.
export const Vote = ({ up }) => (
  <svg className="g-vote" viewBox="0 0 46 40" aria-hidden="true"><path d={up ? 'M23 6L40 34H6Z' : 'M23 34L6 6H40Z'} fill="currentColor" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" /></svg>
);
export const XMark = () => (
  <svg className="ico x-ico" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const Avatar = ({ name, small }) => (
  <span className={small ? 'av sm' : 'av'} style={{ background: color(name) }} aria-hidden="true">{(name || '?')[0].toUpperCase()}</span>
);
export const SEARCH = 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4';
export const FILTER = 'M4 6h16M7 12h10M10 18h4';
export const HIDE = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8';
export const PREFS = 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4';
export const BOOKMARK = 'M6.5 4h11a1 1 0 0 1 1 1v15.5L12 16l-6.5 4.5V5a1 1 0 0 1 1-1z';
export const AiBadge = ({ title = 'Written by AI' }) => <span className="ai" title={title}>AI</span>;

// Isolates render/chunk crashes so one broken view never bricks the whole app.
export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { track('Page crashed'); }
  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { title = 'Something went wrong', label = 'Back to Home', onReset } = this.props;
    return (
      <State title={title}>
        <span>This view ran into an unexpected error.</span>
        <button type="button" className="btn" onClick={() => { this.setState({ failed: false }); onReset?.(); }}>{label}</button>
      </State>
    );
  }
}
// HN Rewind's top row: the tab's name (phones only, elsewhere the tabs say it) and, in the game, how far along it is.
export const RowName = ({ name, note }) => <p className="rw-name"><b>{name}</b>{note && <span>{note}</span>}</p>;
