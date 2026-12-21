import { useEffect, useState } from 'react';
import { ago, when, cleanTitle, color, domainOf, httpUrl, kindOf, plain, topComments } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, SHARE, HIDE, BOOKMARK } from './ui.jsx';
import Cover, { Thumb } from './Cover.jsx';

// read: you opened it (greyed, like a visited link); dot: unread, shown on the Saved list.
export const Title = ({ s, onOpen, read, dot }) => {
  const k = kindOf(s);
  const text = <>{dot && <span className="unread" aria-label="Unread" />}{k && <span className="kind">{k}: </span>}{cleanTitle(s.title)}</>;
  return onOpen
    ? <button type="button" className={read ? 'title read' : 'title'} onClick={onOpen}>{text}</button>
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

// Byline under the title: a domain pill (opens the link), then author and age.
export const Byline = ({ s }) => {
  const url = httpUrl(s.url);
  const dom = url && domainOf(url);
  return (
    <div className="byline">
      {dom && (
        <a className="pill" href={url} target="_blank" rel="noopener">
          <span className="pill-sq" style={{ background: color(dom) }} aria-hidden="true">{dom[0].toUpperCase()}</span>{dom}
        </a>
      )}
      <a className="by" href={userUrl(s.by)} target="_blank" rel="noopener">{s.by}</a>
      <Ago t={s.time} className="t" />
    </div>
  );
};

// Native share sheet where there is one, otherwise copy the HN link.
const Share = ({ id, title }) => {
  const [copied, setCopied] = useState(false);
  const url = `https://news.ycombinator.com/item?id=${id}`;
  const share = () => navigator.share
    ? navigator.share({ title, url }).catch(() => {})
    : navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  return (
    <button type="button" className="act" onClick={share} aria-label="Share">
      <Icon d={SHARE} />{copied && <span className="copied">Link copied</span>}
    </button>
  );
};

// Compact view: domain, title and counts, with a small cover thumbnail. Same clicks as the card.
// One tap stops showing a site; App shows an Undo note and Settings lists what's hidden.
const Hide = ({ dom, onHide, className }) => dom && (
  <button type="button" className={className} onClick={() => onHide(dom)} aria-label={`Hide stories from ${dom}`} data-tip={`Hide stories from ${dom}`}><Icon d={HIDE} /></button>
);

// Save for later: a bookmark, filled when saved. Saved stories live in localStorage (App).
const Save = ({ m, className }) => (
  <button type="button" className={m.saved ? className + ' on' : className} onClick={m.onSave} aria-pressed={m.saved}
    aria-label={m.saved ? 'Remove from saved' : 'Save for later'} data-tip={m.saved ? 'Saved · tap to remove' : 'Save for later'}><Icon d={BOOKMARK} /></button>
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
          {url && <a className="crow-dom" href={url} target="_blank" rel="noopener">{domainOf(url)}</a>}
          {url && <Hide dom={domainOf(url)} onHide={onHide} className="crow-act" />}
          <Save m={m} className="crow-act crow-save" />
        </div>
        <Title s={s} onOpen={onOpen} read={m.read} dot={m.dot} />
        <div className="crow-meta">
          <span className="pts">▲ {s.score ?? 0}</span>
          {s.type !== 'job' && <button type="button" onClick={onOpen}>{n} comments</button>}
          <Ago t={s.time} />
        </div>
      </div>
      <Thumb s={s} url={url} onOpen={onOpen} />
    </article>
  );
}

// A story or comment's age; hover shows the exact date and time at once (data-tip, not the slow title).
export const Ago = ({ t, className }) => <time className={className} dateTime={new Date(t * 1000).toISOString()} data-tip={when(t)} aria-label={when(t)}>{ago(t)}</time>;

// Card: avatar on the left; title, byline, cover and counts; top comments in their own grey box.
// Everything here is one click: title, comments and comment text open the thread; the cover opens the link.
export default function Post({ s, m, onOpen, onHide, onPrefetch, sel }) {
  const n = s.descendants ?? 0;
  const [top, setTop] = useState([]);
  useEffect(() => {
    let live = true;
    topComments(s).then((t) => live && setTop(t));
    return () => { live = false; };
  }, [s.id]);
  const url = httpUrl(s.url);
  return (
    <article className={sel ? 'post row sel' : 'post row'} onClickCapture={readOnLink(url, m.onRead)}
      onMouseEnter={() => onPrefetch?.(s.id, false)} onFocus={() => onPrefetch?.(s.id, false)} onPointerDown={() => onPrefetch?.(s.id, true)}>
      <div className="rail"><Avatar name={s.by} /></div>
      <div>
        <Title s={s} onOpen={onOpen} read={m.read} dot={m.dot} />
        <Byline s={s} />
        <Cover s={s} url={url} onOpen={onOpen} />
        <div className="actions">
          <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s.score ?? 0}</span></span>
          {s.type !== 'job' && (
            <button type="button" className="act" onClick={onOpen} aria-label={`${n} comments`}><Icon d={BUBBLE} /><span className="num">{n}</span></button>
          )}
          <Share id={s.id} title={s.title} />
          <Hide dom={url && domainOf(url)} onHide={onHide} className="act hide" />
          <Save m={m} className={url ? 'act save' : 'act save hide'} />
        </div>

        {top.length > 0 && (
        <div className="tops">
        {top.map((c) => (
          <div className="tc" key={c.id}>
            <Avatar name={c.by} small />
            <div>
              <div className="who sm">
                <a href={userUrl(c.by)} target="_blank" rel="noopener">{c.by}</a>
                {c.by === s.by && <span className="badge">Author</span>}
                <Ago t={c.time} className="t" />
              </div>
              <button type="button" className="tc-text" onClick={onOpen}>{plain(c.text)}</button>
            </div>
          </div>
        ))}
        {n > top.length && <button type="button" className="tops-more" onClick={onOpen}>View all {n} comments</button>}
        </div>
        )}
      </div>
    </article>
  );
}
