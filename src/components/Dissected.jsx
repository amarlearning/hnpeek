import { useEffect, useRef, useState } from 'react';
import { getJSON, item } from '../hn.js';
import { Icon, UP, BUBBLE, OUT, SHARE, CHECK, BACK, AiBadge, State, Skel, XMark } from './ui.jsx';
import DissectedMap from './DissectedMap.jsx';

const ORIGIN = 'https://hnpeek.com';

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
      <button type="button" className={copied ? 'act dx-share done' : 'act dx-share'} onClick={copy} aria-label={copied ? 'Link copied' : 'Copy Dissected link'} data-tip="Copy Dissected link">
        <Icon d={copied ? CHECK : SHARE} />
      </button>
      <a className="act dx-x" href={xUrl} target="_blank" rel="noopener" aria-label="Share on X" data-tip="Share on X">
        <XMark />
      </a>
    </>
  );
};

// onItem: in the feed, the age links to the teardown's own page.
const TeardownCard = ({ d, s, onOpen, onItem }) => (
  <article className="dpost">
    <DissectedMap d={d} s={s} onOpen={onOpen} onItem={onItem}>
      <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{(s?.score ?? d.points).toLocaleString('en-US')}</span></span>
      <button type="button" className="act" onClick={() => onOpen(d.id)} aria-label="Open the comments"><Icon d={BUBBLE} /><span className="num">{d.map.total.toLocaleString('en-US')}</span></button>
      <TeardownShare d={d} />
    </DissectedMap>
  </article>
);

// What the page arrived with, if anything (worker/index.js): one teardown, or the feed's first page as { items, next }. No need to ask for it again.
const GIVEN = JSON.parse(document.getElementById('teardown')?.textContent || 'null');

// Single-teardown permalink view at /dissected/<id>.
export function DissectedItem({ id, onOpen, onBack }) {
  const [d, setD] = useState(GIVEN?.id === id ? GIVEN : null);
  const [stat, setStat] = useState(null);
  const [state, setState] = useState(d ? 'ready' : 'loading'); // loading | ready | missing | error

  const show = (row) => {
    setD(row);
    setState('ready');
    item(row.id).then((s) => s && setStat(s), () => {});
  };
  const load = () => {
    if (GIVEN?.id === id) return show(GIVEN);
    setState('loading');
    fetch(`/api/dissected/${id}?v=2`).then(async (r) => {
      if (r.status === 404) return setState('missing');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { item: row } = await r.json();
      if (!row.map) throw new Error('no map'); // an answer from before the map layout
      show(row);
    }).catch(() => setState('error'));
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
      {state === 'ready' && d && <TeardownCard d={d} s={stat} onOpen={onOpen} />}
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

export default function Dissected({ onOpen, onItem }) {
  const [first] = useState(() => (GIVEN?.items && performance.now() < 300_000 ? GIVEN : null)); // later visits in the same window ask again
  const [list, setList] = useState(first?.items ?? []);
  const [next, setNext] = useState(first?.next ?? null); // created_at cursor for Load more
  const [state, setState] = useState(first ? 'ready' : 'loading'); // loading | ready | error
  const [stats, setStats] = useState({}); // live points/comments per thread id
  const busy = useRef(false);

  const live = (items) => items.forEach((d) => item(d.id).then((s) => s && setStats((m) => ({ ...m, [d.id]: s })), () => {}));
  const load = (before) => {
    if (busy.current) return;
    busy.current = true;
    setState('loading');
    getJSON(`/api/dissected?v=2${before ? `&before=${before}` : ''}`).then(({ items: all, next: n }) => {
      const items = all.filter((d) => d.map); // for the minute after a deploy when an old server may still answer
      setList((l) => (before ? [...l, ...items] : items));
      setNext(n);
      setState('ready');
      live(items);
    }, () => setState('error')).finally(() => { busy.current = false; });
  };
  useEffect(() => { if (first) live(first.items); else load(); }, []);

  return (
    <div>
      <div className="dx-intro">
        <h1>Understand the big threads <AiBadge /></h1>
        <p>HN’s biggest discussions as maps. Every dot is a comment, and the big arguments have names. Open one to read what people said, then jump into the thread.</p>
        <div className="dx-rule">
          <span>From HN’s best list</span>
          <span>Real comments, word for word</span>
          <span>Tap one to read on</span>
        </div>
      </div>

      {list.map((d) => <TeardownCard key={d.id} d={d} s={stats[d.id]} onOpen={onOpen} onItem={onItem} />)}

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
      {state === 'ready' && next && (
        <div className="more"><button type="button" className="btn" onClick={() => load(next)}>Load more teardowns</button></div>
      )}
    </div>
  );
}
