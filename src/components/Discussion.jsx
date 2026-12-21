import { useEffect, useRef, useState } from 'react';
import { clean, item, size, sortComments, tree, valid, SORTS } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, BACK, OUT, REPLY, State, Skel } from './ui.jsx';
import { Ago, Byline, Save, Share, Title, Who } from './Post.jsx';

// Indentation stops growing after this depth (fewer levels on phones, in CSS), so deep threads stay readable.
const CAP = 6;

// One comment and its replies, nested under it. Clicking the fold button or the vertical guide line collapses the whole branch.
const Node = ({ n, op, depth = 0 }) => {
  const [folded, setFolded] = useState(false);
  const kids = (n.children || []).filter(valid);
  const count = size(n);
  const isOp = n.author === op;
  if (folded) {
    const total = count + 1;
    return (
      <div className="c" id={`c${n.id}`}>
        <button type="button" className="c-folded" aria-expanded="false" onClick={() => setFolded(false)}>
          <span className="c-plus" aria-hidden="true">+</span>
          <Avatar name={n.author} small />
          <span className="c-f-who">{n.author}</span>
          {isOp && <span className="badge">Author</span>}
          <Ago t={n.created_at_i} className="c-f-age" />
          <span className="c-f-cnt">{total} {total === 1 ? 'comment' : 'comments'} hidden</span>
        </button>
      </div>
    );
  }
  return (
    <div className="c" id={`c${n.id}`}>
      <div className="c-head">
        <Avatar name={n.author} small />
        <Who name={n.author} op={isOp} time={n.created_at_i} />
        <button type="button" className="fold" aria-expanded="true" onClick={() => setFolded(true)}>
          – {count > 0 ? `${count} ${count === 1 ? 'reply' : 'replies'}` : 'fold'}
        </button>
      </div>
      {/* clean() keeps only p, i, pre, code and http(s) links */}
      <div className="text" dangerouslySetInnerHTML={{ __html: clean(n.text) }} />
      <div className="meta">
        <a className="c-reply" href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">
          <Icon d={REPLY} /><span>Reply on HN</span>
        </a>
      </div>
      {kids.length > 0 && (
        <div className={`branch${depth + 1 >= 3 ? ' d3' : ''}${depth + 1 >= CAP ? ' d6' : ''}`}>
          {depth + 1 < CAP && (
            <button type="button" className="rail-hit" aria-label={`Collapse ${n.author}'s branch`} title="Click line to collapse branch" onClick={() => setFolded(true)} />
          )}
          <div className="branch-kids">
            {kids.map((k) => <Node key={k.id} n={k} op={op} depth={depth + 1} />)}
          </div>
        </div>
      )}
    </div>
  );
};

// Find the first top-level comment that starts below the sticky sort bar.
const findNext = (list) => {
  const sorts = document.querySelector('.disc .sorts');
  if (!list || !sorts) return null;
  const edge = sorts.getBoundingClientRect().bottom;
  return [...list.querySelectorAll('.thread')].find((t) => t.getBoundingClientRect().top > edge + 8) || null;
};
const atBottom = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;

// The discussion page at /item/<id>: the post, then the full comment tree from Algolia.
export default function Discussion({ id, known, saved = false, onSave, onBack }) {
  const [story, setStory] = useState(known); // undefined: loading, null: missing
  const [t, setT] = useState(null); // comment tree. null: loading, false: failed
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0); // bumping it refetches the tree
  const [sort, setSort] = useState('top');
  const [hasNext, setHasNext] = useState(false);
  const list = useRef(null);
  const onHN = `https://news.ycombinator.com/item?id=${id}`;

  useEffect(() => {
    if (!known || !known.kids) item(id).then((s) => (s && !s.deleted && !s.dead ? setStory(s) : !known && setStory(null)), () => {});
    window.scrollTo(0, 0);
  }, [id]);

  // Algolia is sometimes very slow: say so after 8s, give up after 20s (a late answer still lands).
  useEffect(() => {
    let live = true;
    setT(null); setSlow(false);
    const s1 = setTimeout(() => live && setSlow(true), 8000);
    const s2 = setTimeout(() => live && setT((v) => (v === null ? false : v)), 20000);
    tree(id).then((r) => live && setT(r), () => live && setT(false));
    return () => { live = false; clearTimeout(s1); clearTimeout(s2); };
  }, [id, attempt]);

  useEffect(() => {
    if (story?.title) document.title = `${story.title} · HNPeek`;
    return () => { document.title = 'HNPeek'; };
  }, [story?.title]);

  // /item/<id>#c<comment>: once the tree is in, bring that comment into view and mark it.
  useEffect(() => {
    const el = t && /^#c\d+$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (!el) return;
    el.classList.add('hl');
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [t]);

  const kids = t ? sortComments(t, story || {}, sort) : [];
  useEffect(() => {
    if (kids.length < 2) return setHasNext(false);
    const check = () => setHasNext(!atBottom() && Boolean(findNext(list.current)));
    const raf = requestAnimationFrame(check);
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', check); removeEventListener('resize', check); };
  }, [kids.length, sort]);
  return (
    <section className="disc" aria-label="Discussion">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back to the feed" onClick={onBack}><Icon d={BACK} /></button>
        <h1>Thread</h1>
        {story !== null && (
          <a className="disc-hn" href={onHN} target="_blank" rel="noopener" aria-label="View on Hacker News">
            <Icon d={OUT} /><span>HN</span>
          </a>
        )}
      </div>
      {story === null ? (
        <State title="This story isn’t here">
          <span>It was deleted, flagged, or never existed.</span>
          <button type="button" className="btn" onClick={onBack}>Back to the feed</button>
        </State>
      ) : (
        <>
          {story ? (
            <div className="op">
              <Title s={story} />
              <Byline s={story} />
              {story.text && <div className="body-text" dangerouslySetInnerHTML={{ __html: clean(story.text) }} />}
              <div className="actions">
                <span className="act pts"><Icon d={UP} /><span className="num">{story.score ?? 0}</span></span>
                <span className="act"><Icon d={BUBBLE} /><span className="num">{story.descendants ?? 0}</span></span>
                <Share id={story.id} title={story.title} />
                {onSave && <Save m={{ saved, onSave }} className="act save hide" />}
              </div>
            </div>
          ) : t === null && <div className="op"><Skel kind="op" /></div>}
          {kids.length > 0 && (
            <div className="sorts" role="group" aria-label="Sort comments">
              {SORTS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === sort} onClick={() => setSort(k)}>{l}</button>)}
            </div>
          )}
          <div className="threads" ref={list}>
            {t === null && (
              <>
                {slow && <p className="loading">Algolia is slow today. Still trying… <a href={onHN} target="_blank" rel="noopener">Read on HN ↗</a></p>}
                {[0, 1, 2].map((i) => <Skel key={i} kind="thread" />)}
              </>
            )}
            {t === false && (
              <State title="Couldn’t load the comments">
                <span>Algolia’s HN search didn’t answer. The thread is still on HN.</span>
                <div className="state-btns">
                  <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}>Try again</button>
                  <a className="btn" href={onHN} target="_blank" rel="noopener">Read on HN ↗</a>
                </div>
              </State>
            )}
            {t && (kids.length
              ? kids.map((n) => <div className="thread" key={n.id}><Node n={n} op={story?.by} /></div>)
              : <State title="No comments yet"><span>Be the first: <a href={onHN} target="_blank" rel="noopener">comment on HN ↗</a></span></State>)}
          </div>
          {hasNext && (
            <button type="button" className="jump" onClick={() => findNext(list.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Next comment ↓</button>
          )}
        </>
      )}
    </section>
  );
}
