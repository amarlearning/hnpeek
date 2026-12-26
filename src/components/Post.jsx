import { useEffect, useRef, useState } from 'react';
import { ago, color, when, cleanTitle, siteColor, domainOf, httpUrl, kindOf, plain, topComments } from '../hn.js';
import { Avatar, Icon, fly, UP, BUBBLE, SHARE, CHECK, HIDE, BOOKMARK } from './ui.jsx';
import Cover, { Thumb } from './Cover.jsx';
import { track } from '../track.js';

// Normal click navigates in-app; Cmd/Ctrl/middle click opens the thread in a new tab.
export const navClick = (fn) => (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  fn();
};

// read: you opened it (greyed, like a visited link); dot: unread, shown on the Saved list.
export const Title = ({ s, onOpen, read, dot }) => {
  const k = kindOf(s);
  const text = <>{dot && <span className="unread" aria-label="Unread" />}{k && <span className="kind">{k}: </span>}{cleanTitle(s.title)}</>;
  return onOpen
    ? <h2 className="title"><a href={`/item/${s.id}`} className={read ? 'title-link read' : 'title-link'} onClick={navClick(onOpen)}>{text}</a></h2>
    : <h2 className="title">{text}</h2>;
};

const userUrl = (name) => `https://news.ycombinator.com/user?id=${encodeURIComponent(name || '')}`;

export const Who = ({ name, op, time }) => (
  <div className="who">
    <a href={userUrl(name)} target="_blank" rel="noopener">{name}</a>
    {op && <span className="badge">Author</span>}
    <Ago t={time} className="t" />
  </div>
);

// Byline under the title: a domain pill (opens the link) with its hide button, then author and age.
export const Byline = ({ s, onHide }) => {
  const url = httpUrl(s.url);
  const dom = url && domainOf(url);
  return (
    <div className="byline">
      {dom && <a className="pill" href={url} target="_blank" rel="noopener">{dom}</a>}
      <Hide dom={dom} onHide={onHide} className="crow-act crow-hide" />
      <a className="by" href={userUrl(s.by)} target="_blank" rel="noopener">{s.by}</a>
      <Ago t={s.time} className="t" />
    </div>
  );
};

// Native share sheet where there is one, otherwise copy the HN link.
export const Share = ({ id, title }) => {
  const [copied, setCopied] = useState(false);
  const url = `https://news.ycombinator.com/item?id=${id}`;
  const share = () => { track('Shared', { what: 'thread' }); return navigator.share
    ? navigator.share({ title, url }).catch(() => {})
    : navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => {}); };
  return (
    <button type="button" className={copied ? 'act done' : 'act'} onClick={share} aria-label={copied ? 'Link copied' : 'Share'}>
      <Icon d={copied ? CHECK : SHARE} />
    </button>
  );
};

// Compact view: domain, title and counts, with a small cover thumbnail. Same clicks as the card.
// One tap stops showing a site; App shows an Undo note and Settings lists what's hidden.
const Hide = ({ dom, onHide, className }) => dom && onHide && (
  <button type="button" className={className} onClick={(e) => { fly(e.currentTarget, 'to-hidden'); onHide(dom); }} aria-label={`Hide stories from ${dom}`} data-tip={`Hide stories from ${dom}`}><Icon d={HIDE} /></button>
);

// Save for later: a bookmark, filled when saved. Saved stories live in localStorage (App).
export const Save = ({ m, className }) => (
  <button type="button" className={m.saved ? className + ' on' : className} onClick={(e) => { if (!m.saved) fly(e.currentTarget, 'to-saved'); m.onSave(); }} aria-pressed={m.saved}
    aria-label={m.saved ? 'Remove from saved' : 'Save for later'} data-tip={m.saved ? 'Saved · tap to remove' : 'Save for later'}><Icon d={BOOKMARK} /></button>
);

// Story source mark in Cards view: rounded square matching Compact's domain thumbnail (HN orange for text posts).
const SourceMark = ({ dom, by }) => (
  <span className={dom ? 'av mark-sq' : 'av mark-sq text-post'} style={dom ? { background: siteColor(dom) } : undefined} aria-hidden="true">
    {(dom || by || '?')[0].toUpperCase()}
  </span>
);
// Opening the story's link (title pill, cover, thumbnail) counts as reading it.
const readOnLink = (url, onRead) => (e) => { const a = e.target.closest('a'); if (url && a && a.href === new URL(url).href) onRead(); };

// m: { saved, onSave, read, dot, onRead } from App.
export function CompactPost({ s, m, onOpen, onHide, onPrefetch, sel }) {
  const n = s.descendants ?? 0;
  const url = httpUrl(s.url);
  return (
    <article className={sel ? 'crow sel' : 'crow'} onClickCapture={readOnLink(url, m.onRead)}
      onMouseEnter={() => onPrefetch?.(s.id, false)} onFocus={() => onPrefetch?.(s.id, false)} onPointerDown={() => onPrefetch?.(s.id, true)}>
      <div className="crow-body">
        <div className="crow-top">
          {url
            ? <a className="crow-dom" href={url} target="_blank" rel="noopener">{domainOf(url)}</a>
            : <span className="crow-dom">by {s.by}</span>}
          {url && <Hide dom={domainOf(url)} onHide={onHide} className="crow-act crow-hide" />}
        </div>
        <Title s={s} onOpen={onOpen} read={m.read} dot={m.dot} />
        <div className="crow-meta">
          <span className="pts">▲ {s.score ?? 0}</span>
          {s.type !== 'job' && <a href={`/item/${s.id}`} onClick={navClick(onOpen)}>{n} {n === 1 ? 'comment' : 'comments'}</a>}
          <Ago t={s.time} />
          <Save m={m} className="crow-act crow-save" />
        </div>
      </div>
      <Thumb s={s} url={url} onOpen={onOpen} />
    </article>
  );
}

// A story or comment's age; hover shows the exact date and time at once (data-tip, not the slow title).
export const Ago = ({ t, className }) => <time className={className} dateTime={new Date(t * 1000).toISOString()} data-tip={when(t)} aria-label={when(t)}>{ago(t)}</time>;

// Card: avatar on the left; title, byline, cover, top comments and counts. The comments are speech bubbles popping
// out of the cover (the first two), or on phones a strip of cards to swipe (up to four, under the counts).
// Everything here is one click: title, comments and comment text open the thread; the cover opens the link.
export default function Post({ s, m, onOpen, onHide, onPrefetch, sel }) {
  const n = s.descendants ?? 0;
  const hasComments = s.type !== 'job' && n > 0;
  const cardRef = useRef(null);
  const [top, setTop] = useState(hasComments ? null : []); // null: not loaded yet
  useEffect(() => {
    if (!hasComments) return setTop([]);
    let live = true;
    const load = () => topComments(s).then((t) => live && setTop(t));
    if (typeof IntersectionObserver === 'undefined' || !cardRef.current) {
      load();
      return () => { live = false; };
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      load();
    }, { rootMargin: '250px 0px' });
    io.observe(cardRef.current);
    return () => { live = false; io.disconnect(); };
  }, [s.id, hasComments]);
  const url = httpUrl(s.url);
  const dom = url && domainOf(url);
  const talk = hasComments && (!top || top.length > 0);
  return (
    <article ref={cardRef} className={`post row${talk ? ' talk' : ''}${sel ? ' sel' : ''}`} onClickCapture={readOnLink(url, m.onRead)}
      onMouseEnter={() => onPrefetch?.(s.id, false)} onFocus={() => onPrefetch?.(s.id, false)} onPointerDown={() => onPrefetch?.(s.id, true)}>
      <div className="rail"><SourceMark dom={dom} by={s.by} /></div>
      <div className="post-main">
        <Title s={s} onOpen={onOpen} read={m.read} dot={m.dot} />
        <Byline s={s} onHide={onHide} />
        <Cover s={s} url={url} onOpen={onOpen} />
        {talk && top === null && (
          <div className="tops tops-skel" aria-hidden="true">
            {Array.from({ length: Math.min(2, n) }, (_, i) => (
              <div className="tc" key={i}><span className="av" /><div className="tc-bub"><i /><i /></div></div>
            ))}
          </div>
        )}
        {top && top.length > 0 && (
          <div className="tops">
            {top.map((c) => (
              <div className="tc" key={c.id} style={{ '--c': color(c.by) }}>
                <Avatar name={c.by} />
                <div className="tc-bub">
                  <div className="who sm">
                    <a href={userUrl(c.by)} target="_blank" rel="noopener">{c.by}</a>
                    {c.by === s.by && <span className="badge">Author</span>}
                    <Ago t={c.time} className="t" />
                  </div>
                  <p className="tc-text" onClick={onOpen}>{plain(c.text)}</p>
                </div>
              </div>
            ))}
            <a href={`/item/${s.id}`} className="tops-more" onClick={navClick(onOpen)}>{n > 2 ? <>View all <b>{n}</b> comments</> : 'View thread'}</a>
          </div>
        )}
        <div className="actions">
          <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s.score ?? 0}</span></span>
          {s.type !== 'job' && (
            <button type="button" className="act" onClick={onOpen} aria-label={`${n} ${n === 1 ? 'comment' : 'comments'}`}><Icon d={BUBBLE} /><span className="num">{n}</span></button>
          )}
          <Share id={s.id} title={s.title} />
          <Save m={m} className="act save" />
        </div>

      </div>
    </article>
  );
}
