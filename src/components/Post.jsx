import { useState } from 'react';
import { ago, cleanTitle, domainOf, httpUrl, kindOf, plain } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, SHARE } from './ui.jsx';
import Cover, { Thumb } from './Cover.jsx';

export const Title = ({ s, onOpen }) => {
  const k = kindOf(s);
  const text = <>{k && <span className="kind">{k}: </span>}{cleanTitle(s.title)}</>;
  return onOpen
    ? <button type="button" className="title" onClick={onOpen}>{text}</button>
    : <h2 className="title">{text}</h2>;
};

const userUrl = (name) => `https://news.ycombinator.com/user?id=${encodeURIComponent(name || '')}`;

export const Who = ({ name, op, time }) => (
  <div className="who">
    <a href={userUrl(name)} target="_blank" rel="noopener">{name}</a>
    {op && <span className="badge">Author</span>}
    <span className="t">{ago(time)}</span>
  </div>
);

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
export function CompactPost({ s, onOpen }) {
  const n = s.descendants ?? 0;
  const url = httpUrl(s.url);
  return (
    <article className="crow">
      <div className="crow-body">
        {url && <a className="crow-dom" href={url} target="_blank" rel="noopener">{domainOf(url)}</a>}
        <Title s={s} onOpen={onOpen} />
        <div className="crow-meta">
          <span className="pts">▲ {s.score ?? 0}</span>
          {s.type !== 'job' && <button type="button" onClick={onOpen}>{n} comments</button>}
          <span>{ago(s.time)}</span>
          <a href={userUrl(s.by)} target="_blank" rel="noopener">{s.by}</a>
        </div>
      </div>
      <Thumb s={s} url={url} onOpen={onOpen} />
    </article>
  );
}

// Threads layout: avatar with a thread line on the left; post, actions and top comments on the right.
// Everything here is one click: title, comments and comment text open the thread; the cover opens the link.
export default function Post({ s, top, onOpen }) {
  const n = s.descendants ?? 0;
  const url = httpUrl(s.url);
  return (
    <article className="post row">
      <div className="rail"><Avatar name={s.by} />{top.length > 0 && <span className="line" />}</div>
      <div>
        <Who name={s.by} time={s.time} />
        <Title s={s} onOpen={onOpen} />
        <Cover s={s} url={url} onOpen={onOpen} />
        <div className="actions">
          <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s.score ?? 0}</span></span>
          {s.type !== 'job' && (
            <button type="button" className="act" onClick={onOpen} aria-label={`${n} comments`}><Icon d={BUBBLE} /><span className="num">{n}</span></button>
          )}
          <Share id={s.id} title={s.title} />
        </div>

        {top.map((c) => (
          <div className="tc" key={c.id}>
            <Avatar name={c.by} small />
            <div>
              <div className="who sm">
                <a href={userUrl(c.by)} target="_blank" rel="noopener">{c.by}</a>
                {c.by === s.by && <span className="badge">Author</span>}
                <span className="t">{ago(c.time)}</span>
              </div>
              <button type="button" className="tc-text" onClick={onOpen}>{plain(c.text)}</button>
            </div>
          </div>
        ))}
        {top.length > 0 && n > top.length && <button type="button" className="tops-more" onClick={onOpen}>View all {n} comments</button>}
      </div>
    </article>
  );
}
