import { useEffect, useRef, useState } from 'react';
import { PICKS, clean } from '../hn.js';
import { layout, rings } from '../map.js';
import rewind from '../rewind.json';
import thread from '../demo.json';
import { ThreadCard } from './Discussion.jsx';
import Sticker from './Sticker.jsx';
import { Avatar, Icon, BOOKMARK, Face, GitHub, Logo, Vote } from './ui.jsx';
import { REPO } from '../track.js';

// /about: shown, not told, in the order someone would use HNPeek: read a thread, get the gist of a big one, find a good one,
// dig in the archive, play, save, install. One idea and one picture per section; then your data, in plain text.
// The sections run into each other (nothing is a separate block): a slim tinted strip closes the slider, the three faces peek up
// from Rewind's orange, the stickers sit on its lower edge and the phone stands behind your data.
// Keep the lines under "Your data" true to the code.

const STORY = 8863; // Dropbox's launch, 2007; src/demo.json holds a few of its comments, word for word (one broken apostrophe mended)
const OP = 'dhouston';
const demo = [thread[2], thread[0], thread[1]]; // the short comment first: it shows the difference at a glance
const shown = typeof DOMParser === 'undefined' ? [] : demo; // cleaning comments needs a browser: the page sent as text leaves the frame empty
const day = (t) => new Date(t * 1000).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });

// The same comments the way Hacker News sets them.
const Old = ({ n, depth = 0 }) => (
  <>
    <div className="ab-hn" style={{ '--d': depth }}>
      <i />
      <div><small>{n.author} on {day(n.created_at_i)} | {depth > 0 && 'parent | '}next [–]</small><div dangerouslySetInnerHTML={{ __html: clean(n.text) }} /><u>reply</u></div>
    </div>
    {n.children.map((k) => <Old key={k.id} n={k} depth={depth + 1} />)}
  </>
);

// Before on the left (Hacker News), after on the right (HNPeek), HNPeek's eyes on the line between them. HNPeek's side slides
// in with the line, so names and faces are never cut off. A native range input takes the drag, the taps and the arrow keys.
// The line sweeps across once when the page opens.
// The headline is part of it: each half sits on its own side, in that side's type. Screen readers get it whole, from the h1.
const REST_AT = 42; // where the line comes to rest, in percent; .ab-new's smallest width in style.css goes with it
function Compare() {
  const [at, setAt] = useState(null); // null until the reader moves it
  const [look, setLook] = useState(1); // the eyes look where the line is going
  const last = useRef(REST_AT);
  const move = (e) => {
    const v = +e.target.value;
    if (v !== last.current) setLook(Math.sign(v - last.current));
    last.current = v;
    setAt(v);
  };
  return (
    <div className={at === null ? 'ab-cmp ab-open' : 'ab-cmp'} style={{ '--v': (at ?? REST_AT) / 100, '--look': look }}>
      <div className="ab-old" aria-hidden="true" inert>
        <div className="ab-hnbar"><span>Hacker News</span><b>Same comments.</b></div>
        {shown.map((n) => <Old key={n.id} n={n} />)}
      </div>
      <div className="ab-new" aria-hidden="true" inert>
        <div className="ab-newbar"><span><Logo />HNPeek</span><b>Finally readable.</b></div>
        {shown.map((n) => <ThreadCard key={n.id} n={n} op={OP} />)}
      </div>
      <input type="range" min="0" max="100" step="any" value={at ?? REST_AT} onChange={move} aria-label="Compare Hacker News with HNPeek" aria-valuetext={`${Math.round(at ?? REST_AT)}% Hacker News`} />
      <span className="ab-line" aria-hidden="true">
        <svg viewBox="0 0 60 38"><rect width="60" height="38" rx="19" fill="#FF6600" /><circle cx="20" cy="19" r="11" fill="#fff" /><circle cx="40" cy="19" r="11" fill="#fff" />
          <g><circle cx="20" cy="19" r="5.4" fill="#121211" /><circle cx="40" cy="19" r="5.4" fill="#121211" /></g></svg>
        {at === null && <b>Drag me</b>}
      </span>
    </div>
  );
}

// A real teardown's map (December 2026): conversation sizes and the names of its arguments.
const MAP = 51006486;
const NAMED = [['Is Omarchy a real distro?', 204], ['Is hardware support complete?', 57], ['Is it just vibe coding?', 44]];
// A comment and a direct reply from each, passages word for word.
const TALK = [
  [['starky', 'Omarchy is essentially a set of default installed packages and dotfiles that DHH has implemented on top of Arch.'], ['thethimble', 'Omarchy is leaning into "LLM <> OS interop" that is quite powerful and fresh.']],
  [['coldtea', 'Including hdmi/bluetooth/sound/etc?'], ['shinycode', 'No not everything works.']],
  [['kurokawad', "I'm skeptical whether this is a vibe-coded Asahi Linux or not."], ['xiphias2', 'Why are you skeptical? They are not hiding it at all.']],
];
const REST = [49, 44, 17, 15, 15, 15, 14, 10, 9, 9, 8, 7, ...Array(6).fill(6), 5, ...Array(11).fill(4), ...Array(11).fill(3), ...Array(25).fill(2), ...Array(15).fill(1)];
const map = (W, H, letter) => layout({ named: NAMED.map(([label, n], i) => ({ i, n, w: label.length * letter + 24 })), rest: REST, W, H, big: true });
const WIDE = map(750, 320, 7.2), TALL = map(440, 300, 8); // computers, phones
const middle = ({ clusters }) => (Math.min(...clusters.map((q) => q.x - Math.max(q.r, q.w / 2))) + Math.max(...clusters.map((q) => q.x + Math.max(q.r, q.w / 2)))) / 2;
const Dots = ({ dots, W, kind, on, pick }) => (
  <svg className={`ab-dots ${kind}`} viewBox={`${middle(dots) - W / 2} ${dots.top - 4} ${W} ${dots.height + 8}`} style={{ '--dot-w': dots.dot }} aria-hidden="true">
    {dots.clusters.map((q, k) => <path key={k} className={[undefined, 'on top', 'on'][q.i === undefined ? 0 : q.i === on ? 1 : 2]} d={rings(q, dots.c, 1)[0]} onClick={q.i === undefined ? undefined : () => pick(q.i)} />)}
    {dots.clusters.filter((q) => q.i !== undefined).map((q) => (
      <g key={q.i} className={q.i === on ? 'on' : undefined} onClick={() => pick(q.i)} transform={`translate(${q.x} ${q.y + q.r + 19})`}><rect x={-q.w / 2} y="-14" width={q.w} height="28" rx="14" /><text y="4.5" textAnchor="middle">{NAMED[q.i][0]}</text></g>
    ))}
  </svg>
);

// The map and the conversations behind it: pick an argument in either and the other follows. Every conversation is laid out
// at once in the same spot, so the card keeps its height.
function Arguments({ link }) {
  const [on, pick] = useState(2);
  return (
    <>
      <Dots dots={WIDE} W={752} kind="wide" on={on} pick={pick} /><Dots dots={TALL} W={444} kind="tall" on={on} pick={pick} />
      <div className="ab-args">
        <div className="ab-names" role="group" aria-label="Arguments">
          {NAMED.map(([label, n], i) => <button key={label} type="button" aria-pressed={i === on} onClick={() => pick(i)}><b>{label}</b><small>{n} comments</small></button>)}
          <a {...link}>See the whole map</a>
        </div>
        <div className="ab-talk">
          {TALK.map((talk, i) => (
            <div key={i} className={i === on ? 'on' : undefined} inert={i !== on}>
              {talk.map(([by, text]) => <div key={by} className="ab-say"><Avatar name={by} /><p><b>{by}</b>{text}</p></div>)}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// The moments that have a sticker in Rewind, on one line.
const MOMENTS = rewind.filter((s) => [8863, 3078128, 3742902, 7373566, 12907201, 19624226, 25015967, 33804874, 37011324, 41002195].includes(s.id)); // ten of the twenty stickers: all of them wouldn't fit on a line

// One card of the predictions game, playable here (markessien's, 403148 in src/archives.json). As in the game, the card turns
// orange when the reader's guess is right and black when it's wrong.
function Guess({ link }) {
  const [said, setSaid] = useState(null);
  return (
    <div className={['ab-guess', said && (said === 'wrong' ? 'won' : 'lost')].filter(Boolean).join(' ')}>
      <div className="ab-said"><strong>2008</strong><div><p>“…because of those mistakes, Android is dead.”</p><small>markessien, when the first Android phone was two months old</small></div></div>
      <div className="ab-call">
        <svg viewBox="0 0 24 12" aria-hidden="true"><circle cx="6.4" cy="6" r="5.4" /><circle cx="17.6" cy="6" r="5.4" /><circle className="ab-pupil" cx="3.9" cy="6" r="2.6" /><circle className="ab-pupil" cx="15.1" cy="6" r="2.6" /></svg>
        {said === null
          ? <div className="ab-keys"><button type="button" onClick={() => setSaid('right')}><Vote up />Got it right</button><button type="button" onClick={() => setSaid('wrong')}><Vote />Got it wrong</button></div>
          : <div className="ab-answer"><p role="status"><b>{said === 'wrong' ? '+1 karma' : 'No karma for that one'}</b>Two years later, it outsold every rival.</p><a {...link} autoFocus>Play all 20</a></div>}
      </div>
    </div>
  );
}

// The phone app, cut off by the picture's edge.
const Phone = () => (
  <svg className="ab-phone" viewBox="0 0 180 214" aria-hidden="true">
    <rect x="1" y="1" width="178" height="380" rx="30" fill="#121211" stroke="var(--dot)" /><rect x="8" y="8" width="164" height="366" rx="23" fill="var(--panel)" />
    <rect x="66" y="15" width="48" height="13" rx="6.5" fill="#121211" />
    <svg x="20" y="38" width="19" height="19" viewBox="0 0 32 32"><Logo /></svg><text x="45" y="52" fontSize="12.5" fontWeight="650" fill="var(--ink)">HNPeek</text>
    <path d="M8 67h164" stroke="var(--line)" />
    <path d="M23 84h122M23 95h78" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" /><path d="M22 109h54" stroke="var(--dot)" strokeWidth="4" strokeLinecap="round" />
    <rect x="20" y="122" width="140" height="56" rx="10" fill="#1F6B47" /><text x="31" y="164" fontSize="36" fontWeight="700" fill="#fff" opacity=".9">N</text>
    <circle cx="29" cy="193" r="8" fill="#8A3B5C" /><rect x="42" y="168" width="124" height="60" rx="13" fill="var(--panel)" stroke="var(--thread-border)" /><path d="M53 183h92M53 194h100M53 205h64" stroke="var(--dot)" strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

// Three from Rewind (points and comments as in src/rewind.json), drawn like the Saved list: two unread, one read.
const SAVED = [
  ['ciechanow.ski', 'Mechanical Watch', 4298, 413],
  ['deepsouthventures.com', 'I Sell Onions on the Internet', 3015, 435],
  ['mozilla.org', 'Switch from Chrome to Firefox', 3287, 983, true],
];

// The page's last corner folds back to the code under it: these lines draw the logo.
const Peel = () => (
  <a className="ab-peel" href={REPO} target="_blank" rel="noopener">
    <span className="ab-under">
      <code aria-hidden="true">{'<svg viewBox="0 0 32 32">\n<rect rx="8" fill="#FF6600" />\n<circle r="5.2" fill="#fff" />\n<circle r="5.2" fill="#fff" />\n<circle r="2.5" />\n<circle r="2.5" />'}</code>
      <GitHub /><b>Read the code</b>
    </span>
    <span className="ab-flap" />
  </a>
);

export default function About({ onOpen, onPage, onPick }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'About · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  // Links stay real links: a new tab with Cmd/Ctrl, inside HNPeek otherwise.
  const go = (f) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); f(); };
  const page = (path, key) => ({ href: path, onClick: go(() => onPage(path, key)) });
  return (
    <section className="about">
      <div className="ab-hero">
        <h1>Same comments. Finally readable.</h1>
        <Compare />
        <p className="ab-what"><span>Hacker News, with a comment section you can follow.</span> <span>Real thread: <a href={`/item/${STORY}`} onClick={go(() => onOpen(STORY))}>Dropbox’s launch, 2007</a></span></p>
      </div>

      <div className="ab-sec">
        <header>
          <h2>700 comments. Three arguments.</h2>
          <p>Dissected maps the biggest threads. Every dot is a comment, every cluster a conversation. AI names the arguments; the words stay theirs.</p>
        </header>
        <Arguments link={page(`/dissected/${MAP}`, `dissected:${MAP}`)} />
      </div>

      <div className="ab-sec ab-pick">
        <header>
          <h2>Pick a mood. <span>Get a reading list.</span></h2>
          <p>Three shortcuts on Home to the threads worth opening.</p>
        </header>
        <div className="ab-moods">{PICKS.map((p) => <a key={p.key} href={`/?pick=${p.key}`} onClick={go(() => onPick(p.key))}><span><b>{p.label}</b><small>{p.about}</small></span><Face mood={p.mood} /></a>)}</div>
      </div>

      <div className="ab-sec ab-rewind">
        <header>
          <h2>The threads that made Hacker News.</h2>
          <p>Rewind is a hand-picked history, year by year since 2007. <a {...page('/rewind', 'rewind')}>Start at the beginning</a></p>
        </header>
        <div className="ab-years">{MOMENTS.map((s) => <a key={s.id} href={`/item/${s.id}`} aria-label={s.title} data-tip={s.title} onClick={go(() => onOpen(s.id))}><Sticker id={s.id} />{new Date(s.time * 1000).getUTCFullYear()}</a>)}</div>
      </div>

      <div className="ab-sec">
        <header>
          <h2>Old predictions. <span>Your call.</span></h2>
          <p>Hacker News has been guessing the future for years. Try one: did this comment get it right?</p>
        </header>
        <Guess link={page('/rewind/predictions', 'rewind')} />
      </div>

      <div className="ab-sec ab-duo ab-save">
        <header>
          <h2>Save it for later.</h2>
          <p>Tap the bookmark on any story. It waits in your list, no account needed.</p>
        </header>
        <div className="ab-saved" aria-hidden="true">
          <div className="ab-savedbar"><b>Saved</b><span>All 3</span><span>Unread 2</span></div>
          {SAVED.map(([dom, title, points, comments, read]) => (
            <div key={title} className={read ? 'read' : undefined}><span><small>{dom}</small><b>{title}</b><small><i>▲ {points}</i>{comments} comments</small></span><Icon d={BOOKMARK} /></div>
          ))}
        </div>
      </div>

      <div className="ab-sec ab-duo ab-install">
        <header>
          <h2>An app, minus the app store.</h2>
          <p>Add HNPeek to your phone or computer and it opens like any other app.</p>
          <a className="ab-go" {...page('/install', 'install')}>See how to install it</a>
        </header>
        <Phone />
      </div>

      <div className="ab-sec ab-soft ab-data">
        <header><h2>Your data, in plain words.</h2></header>
        <dl>
          <dt>No account</dt><dd>HNPeek is read-only. To vote or reply, every story and comment links to Hacker News.</dd>
          <dt>Stays in your browser</dt><dd>Saved stories, what you’ve read, hidden sites and settings. They don’t sync between devices.</dd>
          <dt>Stories and search</dt><dd>Straight from the <a href="https://github.com/HackerNews/API" target="_blank" rel="noopener">Hacker News API</a> and <a href="https://hn.algolia.com/api" target="_blank" rel="noopener">Algolia</a>, which also gets your searches and any link you share to the app.</dd>
          <dt>Visit counts</dt><dd>Umami counts page views, which features get used, how far down a thread people read, and when something fails to load. It sets no cookies and doesn’t see what you search for, share or hide.</dd>
          <dt>AI</dt><dd>Only in Dissected: it writes the short intro, picks the arguments and names them. HNPeek’s server sends the public thread to Cloudflare’s AI service, never anything about you.</dd>
          <dt>Unofficial</dt><dd>Independent, not affiliated with Y Combinator.</dd>
        </dl>
        <Peel />
      </div>
    </section>
  );
}
