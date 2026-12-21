import { coverOf, firstLine, plain } from '../hn.js';

// Generated post image, one template per kind of post. To add a template:
// one branch in coverOf (src/hn.js) and one case below.
const Art = ({ c, s }) => {
  switch (c.kind) {
    case 'launch': return (
      <>
        <span className="cv-top"><span className="cv-tag">Show HN</span>{c.dom && <span className="cv-site">{c.dom}</span>}</span>
        <span><b className="cv-name">{c.name}</b>{c.tagline && <span className="cv-sub">{c.tagline}</span>}</span>
      </>
    );
    case 'question': return (
      <>
        <span className="cv-quote" aria-hidden="true">“</span>
        <b className="cv-q">{firstLine(plain(c.text)) || c.title}</b>
        <span className="cv-foot">{c.label} · {s.descendants ?? 0} {s.descendants === 1 ? 'comment' : 'comments'}</span>
      </>
    );
    case 'repo': return (
      <>
        <span className="cv-top">{c.host}</span>
        <span><span className="cv-owner">{c.owner} /</span><b className="cv-reponame">{c.repo}</b></span>
        <span className="cv-bars" aria-hidden="true"><i /><i /><i /></span>
      </>
    );
    default: return (
      <>
        <span className="cv-path">{c.path || '/'}</span>
        <span className="cv-big" aria-hidden="true">{c.dom[0]?.toUpperCase()}</span>
        <b className="cv-dom">{c.dom}</b>
      </>
    );
  }
};

// Small square version of the cover for the compact view.
const Mini = ({ c }) => {
  switch (c.kind) {
    case 'launch': return <b className="th-name">{c.name}</b>;
    case 'repo': return <span><span className="th-owner">{c.owner}</span><b className="th-repo">{c.repo}</b></span>;
    case 'question': return <span className="th-glyph">“</span>;
    default: return <span className="th-glyph">{c.dom[0]?.toUpperCase()}</span>;
  }
};

export const Thumb = ({ s, url, onOpen }) => {
  const c = coverOf(s);
  const props = { className: `thumb cv-${c.kind}`, style: c.color ? { '--c': c.color } : undefined, 'aria-hidden': true, tabIndex: -1 };
  return url
    ? <a {...props} href={url} target="_blank" rel="noopener"><Mini c={c} /></a>
    : <button {...props} type="button" onClick={onOpen}><Mini c={c} /></button>;
};

// One click: links open the article, text posts open the thread.
export default function Cover({ s, url, onOpen }) {
  const c = coverOf(s);
  const props = { className: `cover cv-${c.kind}`, style: c.color ? { '--c': c.color } : undefined };
  return url
    ? <a {...props} href={url} target="_blank" rel="noopener" aria-label={`Open ${c.dom || 'link'}`}><Art c={c} s={s} /></a>
    : <button {...props} type="button" onClick={onOpen} aria-label="Open the thread"><Art c={c} s={s} /></button>;
}
