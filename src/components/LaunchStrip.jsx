import { useEffect, useState } from 'react';
import { Icon, CLOSE, UP } from './ui.jsx';

// ponytail: launch day only. It hides itself at midnight Pacific; delete this file, its line in App.jsx, .ph-strip and
// /api/launch in the Worker after that.
const ENDS = Date.UTC(2026, 11, 24, 8);

export default function LaunchStrip({ now = Date.now() }) {
  const [gone, setGone] = useState(() => localStorage.launch === 'closed');
  const [votes, setVotes] = useState(null);
  const off = gone || now >= ENDS;
  useEffect(() => { // the live count; without it the strip just leaves it out
    if (off) return;
    const load = () => { if (!document.hidden) fetch('/api/launch').then((r) => r.json()).then((d) => d.votes && setVotes(d.votes)).catch(() => {}); };
    load();
    const t = setInterval(load, 300e3);
    return () => clearInterval(t);
  }, [off]);
  if (off) return null;
  return (
    <aside className="ph-strip" aria-label="Product Hunt launch">
      <a href="https://www.producthunt.com/products/hnpeek" target="_blank" rel="noopener">
        <span className="ph-p" aria-hidden="true">P</span><b>Live on Product Hunt<span> today</span></b>{votes && <span className="ph-n" aria-label={`${votes} upvotes`}><Icon d={UP} />{votes}</span>}<span className="ph-go">Say hi →</span>
      </a>
      <button type="button" aria-label="Close" onClick={() => { localStorage.launch = 'closed'; setGone(true); }}><Icon d={CLOSE} /></button>
    </aside>
  );
}
