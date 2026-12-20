import { useEffect, useState } from 'react';
import { clean, esc, flatten, httpUrl, item, sortComments, tree, SORTS } from '../hn.js';
import { Avatar, Icon, LinkPreview, CLOSE, UP, BUBBLE, useModal, closeOnBackdrop } from './ui.jsx';
import { Title, Who } from './Post.jsx';

const Comment = ({ n, op, to, line, nested }) => (
  <div className={nested ? 'c nested' : 'c'}>
    <div className="row">
      <div className="rail"><Avatar name={n.author} />{line && <span className="line" />}</div>
      <div>
        <Who name={n.author} op={n.author === op} time={n.created_at_i} />
        {/* clean() keeps only p, i, pre, code and http(s) links */}
        <div className="text" dangerouslySetInnerHTML={{ __html: (to ? `<span class="at">@${esc(to)}</span> ` : '') + clean(n.text) }} />
        <div className="meta"><a href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">Reply on HN</a></div>
      </div>
    </div>
  </div>
);

// A top-level comment with its replies flattened one level, Threads-style.
const Thread = ({ n, op }) => {
  const reps = flatten(n);
  return (
    <div className="thread">
      <Comment n={n} op={op} line={reps.length > 0} />
      {reps.length > 0 && (
        <details>
          <summary>View {reps.length} {reps.length === 1 ? 'reply' : 'replies'}</summary>
          {reps.map(({ c, to }, i) => <Comment key={c.id} n={c} op={op} to={to} line={i < reps.length - 1} nested />)}
        </details>
      )}
    </div>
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
  const url = story && httpUrl(story.url);
  return (
    <dialog ref={ref} aria-label="Thread" onClose={onClose} onClick={closeOnBackdrop}>
      <div className="sheet">
        <div className="sheet-top">
          <span />
          <h2>Thread</h2>
          <button type="button" className="x" aria-label="Close" onClick={() => ref.current.close()}><Icon d={CLOSE} /></button>
        </div>
        <div className="sheet-scroll">
          {story && (
            <div className="op">
              <div className="row">
                <div className="rail"><Avatar name={story.by} /></div>
                <div>
                  <Who name={story.by} time={story.time} />
                  <Title s={story} />
                  {story.text && <div className="body-text" dangerouslySetInnerHTML={{ __html: clean(story.text) }} />}
                  {url && <LinkPreview url={url} />}
                  <div className="actions">
                    <span className="act pts"><Icon d={UP} /><span className="num">{story.score ?? 0}</span></span>
                    <span className="act"><Icon d={BUBBLE} /><span className="num">{story.descendants ?? 0}</span></span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="sorts" role="group" aria-label="Sort comments">
            {SORTS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === sort} onClick={() => setSort(k)}>{l}</button>)}
          </div>
          {t === null && <p className="loading">Loading the thread…</p>}
          {t === false && <p className="loading">Couldn’t load comments from Algolia. Close and try again.</p>}
          {t && (kids.length ? kids.map((n) => <Thread key={n.id} n={n} op={story?.by} />) : <p className="loading">No comments yet.</p>)}
        </div>
      </div>
    </dialog>
  );
}
