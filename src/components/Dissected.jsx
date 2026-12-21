import { useEffect, useRef, useState } from 'react';
import { getJSON, item } from '../hn.js';
import { Icon, UP, BUBBLE, OUT, AiBadge, State, Skel } from './ui.jsx';

const PREV = 'M15 6l-6 6 6 6';
const NEXT = 'M9 6l6 6-6 6';

// Instagram-style carousel: a cover slide, then one slide per part. Native scroll-snap does the swiping.
const Carousel = ({ d }) => {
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
        <section className="cs first" aria-label={`Slide 1 of ${total}`}>
          <span className="cs-top">Dissected <AiBadge /></span>
          <h2>{d.title}</h2>
        </section>
        {d.slides.map((s, i) => (
          <section className="cs part" key={s.kind} aria-label={`Slide ${i + 2} of ${total}: ${s.kind}`}>
            <span className="cs-top">{s.kind}</span>
            <div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              {/* Receipts: the comments this slide is drawn from, each linked on HN. */}
              <p className="by">From {s.sources.map((c, j) => (
                <span key={c.id}>{j > 0 && ' · '}<a href={`https://news.ycombinator.com/item?id=${c.id}`} target="_blank" rel="noopener" title={`“${c.quote}”`}>{c.by}</a></span>
              ))}</p>
            </div>
          </section>
        ))}
      </div>
      {at > 0 && <button type="button" className="cnav prev" aria-label="Previous slide" onClick={() => go(at - 1)}><Icon d={PREV} /></button>}
      {at < total - 1 && <button type="button" className="cnav next" aria-label="Next slide" onClick={() => go(at + 1)}><Icon d={NEXT} /></button>}
      <div className="dots">
        {Array.from({ length: total }, (_, i) => (
          <button key={i} type="button" className={i === at ? 'on' : ''} aria-label={`Go to slide ${i + 1}`} aria-current={i === at} onClick={() => go(i)}><i /></button>
        ))}
      </div>
    </div>
  );
};

const AHEAD = 3, AUTO_MAX = 20; // auto-load up to 20 teardowns on scroll, then show a Load more button so the footer is reachable

export default function Dissected({ onOpen }) {
  const [list, setList] = useState([]);
  const [next, setNext] = useState(null); // created_at cursor for infinite scroll
  const [state, setState] = useState('loading'); // loading | ready | error
  const [stats, setStats] = useState({}); // live points/comments per thread id
  const wrap = useRef(null);
  const busy = useRef(false);

  const load = (before) => {
    if (busy.current) return;
    busy.current = true;
    setState('loading');
    getJSON(`/api/dissected${before ? `?before=${before}` : ''}`).then(({ items, next: n }) => {
      setList((l) => (before ? [...l, ...items] : items));
      setNext(n);
      setState('ready');
      items.forEach((d) => item(d.id).then((s) => s && setStats((m) => ({ ...m, [d.id]: s })), () => {}));
    }, () => setState('error')).finally(() => { busy.current = false; });
  };
  useEffect(() => load(), []);

  useEffect(() => {
    if (state !== 'ready' || !next || list.length >= AUTO_MAX || !wrap.current || typeof IntersectionObserver === 'undefined') return;
    const cards = wrap.current.querySelectorAll('article.dpost');
    const el = cards[Math.max(0, cards.length - AHEAD)];
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      load(next);
    }, { rootMargin: '0px 0px 400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [list.length, next, state]);

  return (
    <div ref={wrap}>
      <div className="dx-intro">
        <h1>Understand the big threads <AiBadge /></h1>
        <p>A map of HN’s biggest discussions: the main arguments, where people disagree, the best counterpoint, and claims worth checking. Every point links to the comments it quotes, so you can jump into the thread where it gets interesting.</p>
        <div className="dx-rule">
          <span>From HN’s best list</span>
          <span>Quotes checked word for word</span>
          <span>Then read the thread</span>
        </div>
      </div>

      {list.map((d) => {
        const s = stats[d.id];
        return (
          <article className="dpost" key={d.id}>
            <Carousel d={d} />
            <div className="dpost-body">
              <div className="actions">
                <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s?.score ?? d.points}</span></span>
                <button type="button" className="act" onClick={() => onOpen(d.id)} aria-label="Open the comments"><Icon d={BUBBLE} /><span className="num">{s?.descendants ?? d.comments}</span></button>
                <a className="act" href={`https://news.ycombinator.com/item?id=${d.id}`} target="_blank" rel="noopener" aria-label="Open the thread on Hacker News"><Icon d={OUT} /></a>
              </div>
              <p className="cap"><b>{d.title}</b></p>
              <p className="note">AI map of the discussion, quotes checked against the real comments. <button type="button" className="dx-read" onClick={() => onOpen(d.id)}>Read the full thread →</button></p>
            </div>
          </article>
        );
      })}

      {state === 'loading' && <Skel kind="card" />}
      {state === 'error' && (
        <State title="Couldn’t load the teardowns">
          <span>The HNPeek server didn’t answer.</span>
          <button type="button" className="btn" onClick={() => load(list.length ? next : undefined)}>Try again</button>
        </State>
      )}
      {state === 'ready' && !list.length && (
        <State title="The first teardowns are on their way">
          <span>HNPeek maps new big threads from HN’s best list. Check back soon.</span>
        </State>
      )}
      {state === 'ready' && next && list.length >= AUTO_MAX && (
        <div className="more"><button type="button" className="btn" onClick={() => load(next)}>Load more teardowns</button></div>
      )}
    </div>
  );
}
