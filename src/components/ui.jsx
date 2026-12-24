import { Component } from 'react';
import { color } from '../hn.js';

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
export const Logo = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#FF6600" />
    <circle cx="10.8" cy="17" r="5.2" fill="#fff" /><circle cx="21.2" cy="17" r="5.2" fill="#fff" />
    <circle cx="13" cy="17.6" r="2.5" fill="#121211" /><circle cx="23.4" cy="17.6" r="2.5" fill="#121211" />
  </svg>
);
// HN Rewind's googly eyes, looking back and rolling backwards (motion in style.css).
export const RewindEyes = () => (
  <svg className="ico rw-eyes" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="6.4" cy="12" r="5.4" fill="#fff" /><circle cx="17.6" cy="12" r="5.4" fill="#fff" />
    <circle className="rw-pupil" cx="3.9" cy="12" r="2.6" fill="#121211" /><circle className="rw-pupil" cx="15.1" cy="12" r="2.6" fill="#121211" />
  </svg>
);
// Animated desktop ↔ phone icon for the "Get the app" header button (motion in style.css).
export const AppIcon = () => (
  <svg className="ico app-morph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g className="app-desk">
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20h7M12 16.5V20" />
    </g>
    <g className="app-phone">
      <rect x="7" y="3" width="10" height="18" rx="2.2" />
      <path d="M10.5 17.5h3" />
    </g>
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
    <svg className="eyes" data-glide="eyes" viewBox="0 0 24 13" aria-hidden="true">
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
export const CLOSE = 'M6 6l12 12M18 6L6 18';

export const Icon = ({ d }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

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
