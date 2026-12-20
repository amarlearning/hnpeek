import { ago, cleanTitle, httpUrl, kindOf, plain } from '../hn.js';
import { Avatar, Icon, LinkPreview, UP, BUBBLE } from './ui.jsx';

export const Title = ({ s, onOpen }) => {
  const k = kindOf(s);
  const text = <>{k && <span className="kind">{k}: </span>}{cleanTitle(s.title)}</>;
  return onOpen
    ? <button type="button" className="title" onClick={onOpen}>{text}</button>
    : <h2 className="title">{text}</h2>;
};

export const Who = ({ name, op, time, children }) => (
  <div className="who">
    {children}
    <a href={`https://news.ycombinator.com/user?id=${encodeURIComponent(name || '')}`} target="_blank" rel="noopener">{name}</a>
    {op && <span className="badge">Author</span>}
    <span className="t">{ago(time)}</span>
  </div>
);

// The story, then its top HN comments in their own tinted block, so the two never blur together.
export default function Post({ s, top, onOpen }) {
  const n = s.descendants ?? 0;
  const url = httpUrl(s.url);
  return (
    <article className="post">
      <div className="row">
        <div className="rail"><Avatar name={s.by} /></div>
        <div>
          <Who name={s.by} time={s.time} />
          <Title s={s} onOpen={onOpen} />
          {!url && s.text && <p className="body-text">{plain(s.text)}</p>}
          {url && <LinkPreview url={url} />}
          <div className="actions">
            <span className="act pts" title="Points"><Icon d={UP} /><span className="num">{s.score ?? 0}</span></span>
            {s.type !== 'job' && (
              <button type="button" className="act" onClick={onOpen} aria-label={`${n} comments`}><Icon d={BUBBLE} /><span className="num">{n}</span></button>
            )}
          </div>

          {top.length > 0 && (
            <div className="tops">
              {top.map((c) => (
                <div className="tc" key={c.id}>
                  <Who name={c.by} op={c.by === s.by} time={c.time}><Avatar name={c.by} small /></Who>
                  <p className="text">{plain(c.text)}</p>
                </div>
              ))}
              {n > top.length && <button type="button" className="tops-more" onClick={onOpen}>View all {n} comments</button>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
