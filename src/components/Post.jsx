import { ago, domainOf, httpUrl, plain } from '../hn.js';
import { Avatar, Icon, Media, UP, BUBBLE, OUT } from './ui.jsx';

export default function Post({ s, top, onOpen }) {
  const dom = domainOf(s.url);
  return (
    <article className="post">
      <header>
        <Avatar name={s.by} />
        <a href={`https://news.ycombinator.com/user?id=${encodeURIComponent(s.by || '')}`} target="_blank" rel="noopener" style={{ fontWeight: 600, textDecoration: 'none' }}>{s.by}</a>
        <time>· {ago(s.time)}</time>
        {dom && <a className="dom" href={httpUrl(s.url)} target="_blank" rel="noopener">{dom}</a>}
      </header>
      <Media s={s} onOpen={onOpen} />
      <div className="actions">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><Icon d={UP} />{s.score ?? 0}</span>
        {s.type !== 'job' && (
          <button type="button" onClick={onOpen} aria-label={`${s.descendants ?? 0} comments`}><Icon d={BUBBLE} />{s.descendants ?? 0}</button>
        )}
        <a href={httpUrl(s.url) || `https://news.ycombinator.com/item?id=${s.id}`} target="_blank" rel="noopener"><Icon d={OUT} />Open</a>
      </div>
      <p className="cap"><b>{s.by}</b> {s.title}</p>
      {top.map((c) => (
        <p className="tc" key={c.id}><b>{c.by}</b>{c.by === s.by && <span className="badge">Author</span>} {plain(c.text)}</p>
      ))}
      {s.descendants > 0 && <button type="button" className="all" onClick={onOpen}>View all {s.descendants} comments</button>}
    </article>
  );
}
