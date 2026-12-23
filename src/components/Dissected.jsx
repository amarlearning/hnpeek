import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getJSON, item } from '../hn.js';
import { Icon, UP, BUBBLE, OUT, SHARE, BACK, AiBadge, State, Skel, XMark } from './ui.jsx';

const PREV = 'M15 6l-6 6 6 6';
const NEXT = 'M9 6l6 6-6 6';
const ORIGIN = 'https://hnpeek.com';

const Progress = ({ at, total }) => (
  <div className="cs-prog" aria-hidden="true">
    {Array.from({ length: total }, (_, i) => <i key={i} className={i <= at ? 'on' : ''} />)}
  </div>
);

const pad2 = (n) => String(n).padStart(2, '0');
const linesOf = (body) => String(body || '').split('\n').map((s) => s.trim()).filter(Boolean);

// Instagram-style carousel: an orange cover slide, then one editorial slide per part with visible receipts.
// start: the slide it opens on (0 is the cover).
const Carousel = ({ d, onOpen, start = 0 }) => {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const total = d.slides.length + 1;
  const go = (n) => track.current.scrollTo({ left: n * track.current.clientWidth, behavior: 'smooth' });
  useLayoutEffect(() => { if (start) track.current.scrollTo({ left: start * track.current.clientWidth, behavior: 'instant' }); }, []);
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
          <div className="cs-hd">
            <Progress at={0} total={total} />
            <div className="cs-meta">
              <span className="cs-top">Dissected <AiBadge /></span>
              <span className="cs-idx">{pad2(1)} / {pad2(total)}</span>
            </div>
          </div>
          <div className="cs-mid">
            <h2>{d.title}</h2>
          </div>
          <p className="cs-hint">{d.slides.length} {d.slides.length === 1 ? 'part' : 'parts'} · swipe or use arrows →</p>
        </section>
        {d.slides.map((s, i) => {
          const lines = linesOf(s.body);
          const lead = s.sources?.[0];
          return (
            <section className="cs part" key={s.kind} aria-label={`Slide ${i + 2} of ${total}: ${s.kind}`}>
              <div className="cs-hd">
                <Progress at={i + 1} total={total} />
                <div className="cs-meta">
                  <span className="cs-pill">{s.kind}</span>
                  <span className="cs-idx">{pad2(i + 2)} / {pad2(total)}</span>
                </div>
              </div>
              <div className="cs-mid">
                <h3>{s.title}</h3>
                {lines.length > 1 ? (
                  <ol className="cs-list">
                    {lines.map((l, k) => <li key={k}><span>{pad2(k + 1)}</span><p>{l}</p></li>)}
                  </ol>
                ) : <p className="cs-body">{s.body}</p>}
              </div>
              {/* Receipts: word-for-word quote, each name opening that comment in HNPeek, with a small link to it on HN. */}
              <div className="cs-rcpt">
                {lead?.quote && <blockquote className="cs-q">“{lead.quote}”</blockquote>}
                <div className="by">
                  <span className="by-lbl">Receipts:</span>
                  {s.sources.map((c) => (
                    <span key={c.id} className="rc">
                      <a href={`/item/${d.id}#c${c.id}`} title={`“${c.quote}”`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onOpen(d.id, c.id); }}>@{c.by}</a>
                      <a className="rc-hn" href={`https://news.ycombinator.com/item?id=${c.id}`} target="_blank" rel="noopener" aria-label={`${c.by}’s comment on Hacker News`} title="Open on Hacker News"><Icon d={OUT} /></a>
                    </span>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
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

// Copy link / native share + direct X share for a Dissected teardown permalink (/dissected/<id>).
const TeardownShare = ({ d }) => {
  const [copied, setCopied] = useState(false);
  const url = `${ORIGIN}/dissected/${d.id}`;
  const xText = `${d.title} — Dissected on HNPeek`;
  const xUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(url)}`;
  const copy = () => {
    if (navigator.share) return navigator.share({ title: xText, url }).catch(() => {});
    navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => {});
  };
  return (
    <>
      <button type="button" className="act dx-share" onClick={copy} aria-label="Copy Dissected link" data-tip="Copy Dissected link">
        <Icon d={SHARE} />{copied && <span className="copied">Link copied</span>}
      </button>
      <a className="act dx-x" href={xUrl} target="_blank" rel="noopener" aria-label="Share on X" data-tip="Share on X">
        <XMark />
      </a>
    </>
  );
};

const TeardownCard = ({ d, s, onOpen, start }) => (
  <article className="dpost">
    <Carousel d={d} onOpen={onOpen} start={start} />
    <div className="dpost-body">
      <div className="actions">
        <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s?.score ?? d.points}</span></span>
        <button type="button" className="act" onClick={() => onOpen(d.id)} aria-label="Open the comments"><Icon d={BUBBLE} /><span className="num">{s?.descendants ?? d.comments}</span></button>
        <a className="act" href={`https://news.ycombinator.com/item?id=${d.id}`} target="_blank" rel="noopener" aria-label="Open the thread on Hacker News" data-tip="Open on HN"><Icon d={OUT} /></a>
        <TeardownShare d={d} />
      </div>
      <p className="cap"><b>{d.title}</b></p>
      <p className="note">AI map of the discussion, quotes checked against the real comments. <button type="button" className="dx-read" onClick={() => onOpen(d.id)}>Read the full thread →</button></p>
    </div>
  </article>
);

const AHEAD = 3, AUTO_MAX = 20; // auto-load up to 20 teardowns on scroll, then show a Load more button so the footer is reachable

// Single-teardown permalink view at /dissected/<id>. #main (the link on its thread) opens it on the main arguments.
export function DissectedItem({ id, onOpen, onBack }) {
  const [d, setD] = useState(null);
  const [stat, setStat] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing | error

  const load = () => {
    setState('loading');
    fetch(`/api/dissected/${id}`).then(async (r) => {
      if (r.status === 404) return setState('missing');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { item: row } = await r.json();
      setD(row);
      setState('ready');
      item(row.id).then((s) => s && setStat(s), () => {});
    }, () => setState('error'));
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    load();
  }, [id]);

  useEffect(() => {
    if (d?.title) document.title = `Dissected: ${d.title} · HNPeek`;
    return () => { document.title = 'HNPeek'; };
  }, [d?.title]);

  return (
    <section className="dx-single" aria-label="Dissected teardown">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back" onClick={onBack}><Icon d={BACK} /></button>
        <h1>Dissected <AiBadge /></h1>
        <a className="disc-hn" href={`https://news.ycombinator.com/item?id=${id}`} target="_blank" rel="noopener" aria-label="View on Hacker News">
          <Icon d={OUT} /><span>HN</span>
        </a>
      </div>
      {state === 'loading' && <Skel kind="card" />}
      {state === 'ready' && d && <TeardownCard d={d} s={stat} onOpen={onOpen} start={location.hash === '#main' ? d.slides.findIndex((x) => x.kind === 'Main arguments') + 1 : 0} />}
      {state === 'missing' && (
        <State title="This teardown isn’t here">
          <span>We haven’t dissected this thread yet — you can still read the discussion directly.</span>
          <div className="state-btns">
            <button type="button" className="btn" onClick={() => onOpen(id)}>Read the thread</button>
            <button type="button" className="btn" onClick={onBack}>All Dissected</button>
          </div>
        </State>
      )}
      {state === 'error' && (
        <State title="Couldn’t load this teardown">
          <span>The HNPeek server didn’t answer.</span>
          <button type="button" className="btn" onClick={load}>Try again</button>
        </State>
      )}
    </section>
  );
}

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

      {list.map((d) => <TeardownCard key={d.id} d={d} s={stats[d.id]} onOpen={onOpen} />)}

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
