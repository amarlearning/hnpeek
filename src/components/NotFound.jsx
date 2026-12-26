import { useEffect } from 'react';
import { Avatar, Icon, BACK } from './ui.jsx';
import { track } from '../track.js';

// Classic HN/dev 2-comment mini-threads; picked deterministically from the missing path.
const THREADS = [
  {
    a: { by: 'dev_local', age: '2m', text: 'Works on my machine.' },
    b: { by: 'ferris_fan', age: '1m', text: 'Have you tried rewriting this URL in Rust?' },
  },
  {
    a: { by: 'senior_sre', age: '4m', text: 'It’s not DNS. There’s no way it’s DNS.' },
    b: { by: 'oncall_eng', age: '2m', text: 'It was DNS. (Actually no, this page really isn’t here.)' },
  },
  {
    a: { by: 'hn_regular', age: '6m', text: 'Why didn’t they just put this route in SQLite?' },
    b: { by: 'nobody', op: true, age: '3m', text: 'Because the route isn’t in the database either.' },
  },
  {
    a: { by: 'cache_skeptic', age: '5m', text: 'There are only two hard things in CS: cache invalidation, naming things, and off-by-one errors.' },
    b: { by: 'pedant42', age: '1m', text: 'Technically this is a 404, not a 403. Off by one indeed.' },
  },
];

const pick = (s) => THREADS[[...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % THREADS.length];

export default function NotFound({ path = location.pathname, onHome, onRewind }) {
  useEffect(() => {
    track('Dead end', { what: 'no such page' });
    window.scrollTo(0, 0);
    document.title = '404 · HNPeek';
    // Unknown paths answer 200 (single-page fallback), so this keeps them out of search results.
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(meta);
    return () => { document.title = 'HNPeek'; meta.remove(); };
  }, []);

  const { a, b } = pick(path);
  return (
    <section className="nf" aria-label="Page not found">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back to the front page" onClick={onHome}><Icon d={BACK} /></button>
        <h1>404</h1>
        <span className="nf-code">HTTP 404</span>
      </div>
      <div className="nf-body">
        <p className="nf-path">GET {path}</p>
        <h2 className="title">Ask HN: Where did this page go? <span className="nf-dead">[dead]</span></h2>
        <p className="nf-meta"><span>▲ 0</span><span>2 comments</span><span>by nobody</span><span>just now</span></p>

        <div className="thread nf-thread">
          <div className="c">
            <div className="c-head">
              <Avatar name={a.by} small />
              <div className="who"><b>{a.by}</b><span className="t">{a.age}</span></div>
            </div>
            <div className="text"><p>{a.text}</p></div>
            <div className="branch">
              <span className="rail-hit nf-rail" aria-hidden="true" />
              <div className="branch-kids">
                <div className="c">
                  <div className="c-head">
                    <Avatar name={b.by} small />
                    <div className="who">
                      <b>{b.by}</b>
                      {b.op && <span className="badge">Author</span>}
                      <span className="t">{b.age}</span>
                    </div>
                  </div>
                  <div className="text"><p>{b.text}</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="nf-actions">
          <button type="button" className="btn nf-home" onClick={onHome}>Back to the front page</button>
          <a href="/rewind" className="btn" onClick={onRewind}>Browse HN Rewind</a>
        </div>
      </div>
    </section>
  );
}
