import { useEffect, useRef, useState } from 'react';
import { clean, item, size, sortComments, tree, valid, SORTS } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, BACK } from './ui.jsx';
import { Byline, Title, Who } from './Post.jsx';

// Indentation stops growing after this depth (fewer levels on phones, in CSS), so deep threads stay readable.
const CAP = 6;

// One comment and its replies, nested under it. Everything is open; folding a branch is optional.
const Node = ({ n, op, depth = 0 }) => {
  const [folded, setFolded] = useState(false);
  const kids = (n.children || []).filter(valid);
  const count = size(n);
  return (
    <div className="c">
      <div className="c-head">
        <Avatar name={n.author} small />
        <Who name={n.author} op={n.author === op} time={n.created_at_i} />
        {count > 0 && (
          <button type="button" className="fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
            {folded ? '+' : '–'} {count} {count === 1 ? 'reply' : 'replies'}
          </button>
        )}
      </div>
      {/* clean() keeps only p, i, pre, code and http(s) links */}
      <div className="text" dangerouslySetInnerHTML={{ __html: clean(n.text) }} />
      <div className="meta"><a href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">Reply on HN</a></div>
      {!folded && kids.length > 0 && (
        <div className={`kids${depth + 1 >= 3 ? ' d3' : ''}${depth + 1 >= CAP ? ' d6' : ''}`}>
          {kids.map((k) => <Node key={k.id} n={k} op={op} depth={depth + 1} />)}
        </div>
      )}
    </div>
  );
};

// Scroll to the first top-level comment that starts below the sticky sort bar.
const nextThread = (list) => {
  const edge = document.querySelector('.disc .sorts').getBoundingClientRect().bottom;
  const next = [...list.querySelectorAll('.thread')].find((t) => t.getBoundingClientRect().top > edge + 8);
  next?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// The discussion page at /item/<id>: the post, then the full comment tree from Algolia.
export default function Discussion({ id, known, onBack }) {
  const [story, setStory] = useState(known);
  const [t, setT] = useState(null); // null: loading, false: failed
  const [sort, setSort] = useState('top');
  const list = useRef(null);

  useEffect(() => {
    if (!known) item(id).then(setStory, () => setStory(null));
    tree(id).then(setT, () => setT(false));
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (story?.title) document.title = `${story.title} · HNgram`;
    return () => { document.title = 'HNgram'; };
  }, [story?.title]);

  const kids = t ? sortComments(t, story || {}, sort) : [];
  return (
    <section className="disc" aria-label="Discussion">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back to the feed" onClick={onBack}><Icon d={BACK} /></button>
        <h1>Thread</h1>
      </div>
      {story && (
        <div className="op">
          <Title s={story} />
          <Byline s={story} />
          {story.text && <div className="body-text" dangerouslySetInnerHTML={{ __html: clean(story.text) }} />}
          <div className="actions">
            <span className="act pts"><Icon d={UP} /><span className="num">{story.score ?? 0}</span></span>
            <span className="act"><Icon d={BUBBLE} /><span className="num">{story.descendants ?? 0}</span></span>
          </div>
        </div>
      )}
      <div className="sorts" role="group" aria-label="Sort comments">
        {SORTS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === sort} onClick={() => setSort(k)}>{l}</button>)}
      </div>
      <div className="threads" ref={list}>
        {t === null && <p className="loading">Loading the thread…</p>}
        {t === false && <p className="loading">Couldn’t load comments from Algolia. Go back and try again.</p>}
        {t && (kids.length
          ? kids.map((n) => <div className="thread" key={n.id}><Node n={n} op={story?.by} /></div>)
          : <p className="loading">No comments yet.</p>)}
      </div>
      {kids.length > 1 && (
        <button type="button" className="jump" onClick={() => nextThread(list.current)}>Next comment ↓</button>
      )}
    </section>
  );
}
