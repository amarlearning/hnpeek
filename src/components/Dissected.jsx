import { useEffect, useRef, useState } from 'react';
import { DISSECTED, MIN_POINTS, DAILY_CAP } from '../dissected.js';
import { item } from '../hn.js';
import { Icon, UP, BUBBLE, OUT } from './ui.jsx';

export const AiBadge = () => <span className="ai" title="Written by AI">AI</span>;

const PREV = 'M15 6l-6 6 6 6';
const NEXT = 'M9 6l6 6-6 6';

// Instagram-style carousel: a cover slide, then one slide per part. Native scroll-snap does the swiping.
const Carousel = ({ d, stats }) => {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const total = d.slides.length + 1;
  const go = (n) => track.current.scrollTo({ left: n * track.current.clientWidth, behavior: 'smooth' });
  const onScroll = (e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight' && at < total - 1) { e.preventDefault(); go(at + 1); }
    if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); go(at - 1); }
  };

  return (
    <div className="carousel">
      <div className="track" ref={track} onScroll={onScroll} onKeyDown={onKeyDown} tabIndex={0}
        role="region" aria-roledescription="carousel" aria-label={`Dissected: ${d.title}`}>
        <section className="cs cover" aria-label={`Slide 1 of ${total}`}>
          <span className="cs-top">Dissected <AiBadge /></span>
          <h3>{d.title}</h3>
          <span className="cs-foot"><span>{stats ? `${stats.score} points · ${stats.descendants ?? 0} comments` : ''}</span><span>{d.slides.length} parts</span></span>
        </section>
        {d.slides.map(([k, title, body, by], i) => (
          <section className="cs part" key={k} aria-label={`Slide ${i + 2} of ${total}: ${k}`}>
            <span className="cs-top">{k}</span>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
              {by && <p className="by">From {by}</p>}
            </div>
            <span className="cs-foot"><span>{d.title}</span><span>{i + 2}/{total}</span></span>
          </section>
        ))}
      </div>
      {at > 0 && <button type="button" className="cnav prev" aria-label="Previous slide" onClick={() => go(at - 1)}><Icon d={PREV} /></button>}
      {at < total - 1 && <button type="button" className="cnav next" aria-label="Next slide" onClick={() => go(at + 1)}><Icon d={NEXT} /></button>}
      <div className="dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i === at ? 'on' : ''} />)}</div>
    </div>
  );
};

export default function Dissected({ onOpen }) {
  const [stats, setStats] = useState({}); // live points/comments per thread id

  useEffect(() => {
    DISSECTED.forEach((d) => item(d.id).then((s) => s && setStats((m) => ({ ...m, [d.id]: s })), () => {}));
  }, []);

  return (
    <>
      <div className="dx-intro">
        <h1>Dissected <AiBadge /></h1>
        <p>AI teardowns of HN’s biggest threads: the consensus, the best pushback, the expert, and what nobody answered. AI is spent only on threads worth it, and every teardown links back to the real comments.</p>
        <div className="dx-rule">
          <span><b>{MIN_POINTS}+</b>points to qualify</span>
          <span><b>{DAILY_CAP}</b>threads a day, most argued first</span>
          <span>Sample data for now</span>
        </div>
      </div>

      {DISSECTED.map((d) => {
        const s = stats[d.id];
        return (
          <article className="dpost" key={d.id}>
            <header className="dpost-head">
              <span className="av dx-av" aria-hidden="true">D</span>
              <b>Dissected</b><AiBadge />
              <span className="t">{d.slides.length} parts</span>
            </header>
            <Carousel d={d} stats={s} />
            <div className="dpost-body">
              <div className="actions">
                {s && <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s.score}</span></span>}
                <button type="button" className="act" onClick={() => onOpen(d.id)} aria-label="Open the comments"><Icon d={BUBBLE} />{s && <span className="num">{s.descendants ?? 0}</span>}</button>
                <a className="act" href={`https://news.ycombinator.com/item?id=${d.id}`} target="_blank" rel="noopener" aria-label="Open the thread on Hacker News"><Icon d={OUT} /></a>
              </div>
              <p className="cap"><b>{d.title}</b></p>
              <p className="note">AI summary of the thread. Check it against the real comments.</p>
            </div>
          </article>
        );
      })}
    </>
  );
}
