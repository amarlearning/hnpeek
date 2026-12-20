import { useEffect, useState } from 'react';
import { ago, clean, esc, flatten, item, sortComments, tree, SORTS } from '../hn.js';
import { Avatar, Icon, Media, CLOSE, useModal, closeOnBackdrop } from './ui.jsx';

const Comment = ({ n, op, to }) => (
  <div className="c">
    <Avatar name={n.author} />
    <div className="cb">
      <b>{n.author}</b>{n.author === op && <span className="badge">Author</span>}
      {/* clean() keeps only p, i, pre, code and http(s) links */}
      <div className="t" dangerouslySetInnerHTML={{ __html: (to ? `<span class="at">@${esc(to)}</span> ` : '') + clean(n.text) }} />
      <div className="meta"><span>{ago(n.created_at_i)}</span><a href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">reply on HN</a></div>
    </div>
  </div>
);

// A top-level comment with its replies flattened one level, Instagram-style.
const Thread = ({ n, op }) => {
  const reps = flatten(n);
  return (
    <>
      <Comment n={n} op={op} />
      {reps.length > 0 && (
        <details>
          <summary>View {reps.length} {reps.length === 1 ? 'reply' : 'replies'}</summary>
          {reps.map(({ c, to }) => <Comment key={c.id} n={c} op={op} to={to} />)}
        </details>
      )}
    </>
  );
};

export default function PostDialog({ id, known, onClose }) {
  const ref = useModal();
  const [story, setStory] = useState(known);
  const [t, setT] = useState(null); // null: loading, false: failed
  const [sort, setSort] = useState('top');

  useEffect(() => {
    if (!known) item(id).then(setStory, () => ref.current?.close());
    tree(id).then(setT, () => setT(false));
  }, [id]);

  const kids = t ? sortComments(t, story || {}, sort) : [];
  return (
    <dialog ref={ref} aria-label="Post and comments" onClose={onClose} onClick={closeOnBackdrop}>
      {story && (
        <div className="pd">
          <Media s={story} />
          <div className="pside">
            <div className="phead">
              <Avatar name={story.by} />
              <div><b>{story.by}</b><div style={{ fontSize: 12, color: 'var(--mute)' }}>{story.score} points · {story.descendants ?? 0} comments · {ago(story.time)}</div></div>
              <button type="button" className="x" aria-label="Close" onClick={() => ref.current.close()}><Icon d={CLOSE} /></button>
            </div>
            <div className="sorts" role="group" aria-label="Sort comments">
              {SORTS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === sort} onClick={() => setSort(k)}>{l}</button>)}
            </div>
            <div className="clist">
              <p className="cap" style={{ margin: '8px 0 12px' }}><b>{story.by}</b> {story.title}</p>
              {story.text && <div className="cb"><div className="t" dangerouslySetInnerHTML={{ __html: clean(story.text) }} /></div>}
              {t === null && <p className="loading">Loading the thread…</p>}
              {t === false && <p className="loading">Couldn’t load comments from Algolia.</p>}
              {t && (kids.length ? kids.map((n) => <Thread key={n.id} n={n} op={story.by} />) : <p className="loading">No comments yet.</p>)}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
