import { useEffect } from 'react';
import { domainOf, httpUrl } from '../hn.js';
import { Icon, BACK } from './ui.jsx';
import { Title } from './Post.jsx';
import STORIES from '../timemachine.json';

// /time-machine: hand-picked threads that defined HN, oldest first. The list is a static
// snapshot in src/timemachine.json (points and comments as of 2026-12-21); edit it by hand.
const YEARS = [...new Set(STORIES.map((s) => new Date(s.time * 1000).getUTCFullYear()))];
const byYear = YEARS.map((y) => [y, STORIES.filter((s) => new Date(s.time * 1000).getUTCFullYear() === y)]);
const day = (t) => new Date(t * 1000).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
let lastY = 0; // where the reader was, so Back from a thread lands in the same year

export default function TimeMachine({ onBack, onOpen, read }) {
  useEffect(() => {
    window.scrollTo(0, lastY);
    document.title = 'Time Machine · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  const open = (id) => { lastY = window.scrollY; onOpen(id); };
  const jump = (y) => document.getElementById(`y${y}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <section className="tm">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back to the feed" onClick={() => { lastY = 0; onBack(); }}><Icon d={BACK} /></button>
        <h1>Time Machine</h1>
      </div>
      <div className="tm-head">
        <p>The threads that defined Hacker News, year by year since {YEARS[0]}. Picked by hand; open any one to read the original discussion.</p>
        <nav className="tm-years" aria-label="Jump to a year">
          {YEARS.map((y) => <button key={y} type="button" onClick={() => jump(y)}>{y}</button>)}
        </nav>
      </div>
      <ol className="tm-list">
        {byYear.map(([y, list]) => (
          <li key={y} id={`y${y}`} className="tm-year">
            <h2>{y}<span>{list.length} {list.length === 1 ? 'story' : 'stories'}</span></h2>
            <ol>
              {list.map((s) => {
                const url = httpUrl(s.url);
                return (
                  <li key={s.id} className="tm-item">
                    <time className="tm-day" dateTime={new Date(s.time * 1000).toISOString()}>{day(s.time)}</time>
                    <div>
                      <Title s={s} onOpen={() => open(s.id)} read={read.has(s.id)} />
                      <div className="crow-meta">
                        {url && <a href={url} target="_blank" rel="noopener">{domainOf(url)}</a>}
                        <span className="pts">▲ {s.score}</span>
                        <button type="button" onClick={() => open(s.id)}>{s.descendants} comments</button>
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
    </section>
  );
}
