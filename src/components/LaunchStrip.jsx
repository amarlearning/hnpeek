import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon, CLOSE, UP } from './ui.jsx';

// Product Hunt launch day: an orange line above the top bar on computers (below it in the installed app when its title bar is hidden); on phones and tablets a card that springs up once,
// after 10 s on the feeds, and tucks into the same line when closed. The line's × hides it for this
// visit only: it's back on the next load, or after 5+ minutes away (localStorage.launch: set once the card was shown). ponytail: it hides itself at midnight Pacific; delete this file, its lines in App.jsx, the
// "Product Hunt" block in style.css, .ph-pop in Nudge.jsx and /api/launch in the Worker after that.
const ENDS = Date.UTC(2026, 11, 24, 8);
const WAIT = 10;
const AWAY = 5 * 60e3;
const PH = { href: 'https://www.producthunt.com/products/hnpeek', target: '_blank', rel: 'noopener' };

// desk: a computer. on: a feed is showing on its own.
export default function LaunchStrip({ desk, on, now = Date.now() }) {
  const [seen, setSeen] = useState(() => (desk || localStorage.launch ? 'bar' : ''));
  const [votes, setVotes] = useState(null);
  const [pop, setPop] = useState(''); // the card: '', 'in' or 'bye'
  const n = useRef(0);
  const off = seen === 'closed' || now >= ENDS;
  const bar = seen === 'bar' && !pop;

  useEffect(() => { // phones keep a tab alive for days, so coming back to it counts as a new visit
    if (seen !== 'closed') return;
    let left = 0;
    const flip = () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > AWAY) setSeen('bar'); };
    document.addEventListener('visibilitychange', flip);
    return () => document.removeEventListener('visibilitychange', flip);
  }, [seen]);

  useEffect(() => { // the live count; without it the words just leave it out
    if (off) return;
    const load = () => fetch('/api/launch').then((r) => r.json()).then((d) => d.votes && setVotes(d.votes)).catch(() => {});
    load(); // also in a tab opened in the background, or it would show without the count at first
    const t = setInterval(() => document.hidden || load(), 300e3);
    return () => clearInterval(t);
  }, [off]);

  useEffect(() => {
    if (pop === 'bye') { const t = setTimeout(() => setPop(''), 320); return () => clearTimeout(t); }
    if (pop) return on ? undefined : setPop(''); // they read on: that's a no
    if (off || seen || !on) return;
    const t = setInterval(() => {
      if (document.hidden || ++n.current < WAIT || document.querySelector('.hint, .pull, .nudge')) return; // one pointer at a time
      localStorage.launch = 'bar'; // shown once, whatever they do with it
      setSeen('bar');
      setPop('in');
    }, 1000);
    return () => clearInterval(t);
  }, [off, seen, on, pop]);

  const had = useRef(bar);
  useLayoutEffect(() => { // the line lands above what they're reading: hold the page still where the browser doesn't (Safari)
    if (bar && !had.current && on && window.scrollY > 0 && !CSS.supports('overflow-anchor', 'auto')) window.scrollBy(0, 44);
    had.current = bar;
  }, [bar, on]);

  if (off || !on) return null;
  if (bar) {
    return (
      <aside className={desk ? 'ph-strip' : 'ph-strip drop'} aria-label="Product Hunt launch">
        <a {...PH}>
          <span className="ph-p" aria-hidden="true">P</span><b>Live on Product Hunt today</b>
          {votes && <span className="ph-n" role="img" aria-label={`${votes} upvotes`}><Icon d={UP} />{votes}</span>}
        </a>
        <button type="button" aria-label="Close" onClick={() => setSeen('closed')}><Icon d={CLOSE} /></button>
      </aside>
    );
  }
  if (!pop) return null;
  return (
    <aside className={`ph-pop ${pop}`} role="status" aria-label="Product Hunt launch">
      <svg className="ph-eyes" viewBox="0 0 136 66" aria-hidden="true">
        {[34, 102].map((x) => <g key={x}><circle cx={x} cy="33" r="32" fill="#fff" /><circle className="ph-pupil" cx={x} cy="33" r="15" fill="#121211" /></g>)}
      </svg>
      <b>We’re live on Product Hunt!</b>
      {votes
        ? <p><span className="ph-count" role="img" aria-label={votes}>{[0, 1, 2, 3, 4].map((i) => <Icon key={i} d={UP} />)}<Icon d={UP} /><em style={{ '--n': votes }} /></span> people say we’re good.<br />What do you think?</p>
        : <p>Take a look and tell us<br />what you think.</p>}
      <a {...PH} onClick={() => setPop('bye')}>Come say hi <i>→</i></a>
      <button type="button" aria-label="Close" onClick={() => setPop('bye')}><Icon d={CLOSE} /></button>
    </aside>
  );
}
