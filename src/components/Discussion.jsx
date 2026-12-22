import { useEffect, useRef, useState } from 'react';
import { clean, item, plain, size, sortComments, tree, valid, SORTS } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, BACK, CLOSE, OUT, REPLY, State, Skel } from './ui.jsx';
import { Ago, Byline, Save, Share, Title, Who } from './Post.jsx';

// Indentation stops growing after this depth (fewer levels on phones, in CSS), so deep threads stay readable.
const CAP = 6;

const hasComment = (n, targetId) => {
  if (!n || !targetId) return false;
  if (n.id === targetId) return true;
  return (n.children || []).some((c) => hasComment(c, targetId));
};

// Nested reply node inside an expanded top-level thread. Clicking the fold button or guide rail collapses its branch.
const Node = ({ n, op, depth = 1 }) => {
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
        <div className="c-tools">
          <a className="c-reply" href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">
            <Icon d={REPLY} /><span>Reply on HN</span>
          </a>
          <button type="button" className="fold" aria-expanded="true" onClick={() => setFolded(true)}>
            – {count > 0 ? `${count} ${count === 1 ? 'reply' : 'replies'}` : 'fold'}
          </button>
        </div>
      </div>
      {/* clean() keeps only p, blockquote.q, i, pre, code and http(s) links */}
      <div className="text" dangerouslySetInnerHTML={{ __html: clean(n.text) }} />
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

// Top-level comment card (Option C: Top-Level First). Shows the main comment + a 1-line top-reply preview;
// clicking "View all N replies" expands the nested conversation inline.
const ThreadCard = ({ n, op, open, onToggle }) => {
  const kids = (n.children || []).filter(valid);
  const count = size(n);
  const isOp = n.author === op;
  const topReply = kids[0];

  return (
    <article className="thread" id={`c${n.id}`}>
      <div className="c top-c">
        <div className="c-head">
          <Avatar name={n.author} />
          <Who name={n.author} op={isOp} time={n.created_at_i} />
          <div className="c-tools">
            <a className="c-reply" href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">
              <Icon d={REPLY} /><span>Reply on HN</span>
            </a>
            {count > 0 && (
              <span className="reply-cnt">{count} {count === 1 ? 'reply' : 'replies'}</span>
            )}
          </div>
        </div>
        <div className="text top-text" dangerouslySetInnerHTML={{ __html: clean(n.text) }} />
      </div>

      {count > 0 && !open && topReply && (
        <button type="button" className="reply-peek" aria-expanded="false" onClick={onToggle}>
          <Avatar name={topReply.author} small />
          <span className="peek-body">
            <span className="peek-line"><b>{topReply.author}</b> {plain(topReply.text)}</span>
            <span className="peek-cta">View {count === 1 ? '1 reply' : `all ${count} replies`} →</span>
          </span>
        </button>
      )}

      {count > 0 && open && (
        <div className="replies-drawer">
          <div className="replies-bar">
            <span>Replies to {n.author}</span>
            <button type="button" aria-expanded="true" onClick={onToggle}>Collapse replies</button>
          </div>
          <div className="replies-list">
            {kids.map((k) => <Node key={k.id} n={k} op={op} depth={1} />)}
          </div>
        </div>
      )}
    </article>
  );
};

// Find the first top-level comment that starts below the sticky sort bar.
const findNext = (list) => {
  const sorts = document.querySelector('.disc .sorts');
  if (!list || !sorts) return null;
  const edge = sorts.getBoundingClientRect().bottom;
  return [...list.querySelectorAll('.thread')].find((t) => t.getBoundingClientRect().top > edge + 8) || null;
};
const atBottom = (box) => box
  ? box.scrollTop + box.clientHeight >= box.scrollHeight - 8
  : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;

// The discussion page at /item/<id>: the post, then top-level comment cards with expandable replies.
// pane: shown beside the feed in the desktop app, where the pane scrolls instead of the window.
export default function Discussion({ id, known, saved = false, onSave, onBack, pane = false }) {
  const [story, setStory] = useState(known); // undefined: loading, null: missing
  const [t, setT] = useState(null); // comment tree. null: loading, false: failed
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0); // bumping it refetches the tree
  const [sort, setSort] = useState('top');
  const [openMap, setOpenMap] = useState({}); // top-level comment id -> boolean
  const [expandAll, setExpandAll] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const list = useRef(null);
  const root = useRef(null);
  const box = () => (pane ? root.current?.closest('.pane') : null);
  const onHN = `https://news.ycombinator.com/item?id=${id}`;

  useEffect(() => {
    if (!known || !known.kids) item(id).then((s) => (s && !s.deleted && !s.dead ? setStory(s) : !known && setStory(null)), () => {});
  }, [id]);
  useEffect(() => { (box() || window).scrollTo(0, 0); }, [id, pane]);

  // Algolia is sometimes very slow: say so after 8s, give up after 20s (a late answer still lands).
  useEffect(() => {
    let live = true;
    setT(null); setSlow(false); setOpenMap({}); setExpandAll(false);
    const s1 = setTimeout(() => live && setSlow(true), 8000);
    const s2 = setTimeout(() => live && setT((v) => (v === null ? false : v)), 20000);
    tree(id).then((r) => live && setT(r), () => live && setT(false));
    return () => { live = false; clearTimeout(s1); clearTimeout(s2); };
  }, [id, attempt]);

  useEffect(() => {
    if (story?.title) document.title = `${story.title} · HNPeek`;
    return () => { document.title = 'HNPeek'; };
  }, [story?.title]);

  const kids = t ? sortComments(t, story || {}, sort) : [];
  const hasAnyReplies = kids.some((n) => size(n) > 0);
  const isOpen = (cid) => (cid in openMap ? openMap[cid] : expandAll);
  const toggleOne = (cid) => setOpenMap((m) => ({ ...m, [cid]: !(cid in m ? m[cid] : expandAll) }));
  const toggleAll = () => {
    const next = !expandAll;
    setExpandAll(next);
    setOpenMap({});
  };

  // /item/<id>#c<comment>: auto-expand the containing top-level thread, then scroll to and highlight the comment.
  useEffect(() => {
    if (!t || !/^#c\d+$/.test(location.hash)) return;
    const targetId = Number(location.hash.slice(2));
    const parent = (t.children || []).find((n) => n.id !== targetId && hasComment(n, targetId));
    if (parent && !isOpen(parent.id)) {
      setOpenMap((m) => ({ ...m, [parent.id]: true }));
      return;
    }
    const el = document.getElementById(`c${targetId}`);
    if (!el) return;
    el.classList.add('hl');
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [t, openMap]);

  useEffect(() => {
    if (kids.length < 2) return setHasNext(false);
    const check = () => setHasNext(!atBottom(box()) && Boolean(findNext(list.current)));
    const raf = requestAnimationFrame(check);
    const target = box() || window;
    target.addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check, { passive: true });
    return () => { cancelAnimationFrame(raf); target.removeEventListener('scroll', check); removeEventListener('resize', check); };
  }, [kids.length, sort, expandAll, openMap, pane]);

  return (
    <section className="disc" aria-label="Discussion" ref={root}>
      <div className="disc-top">
        <button type="button" className="x" aria-label={pane ? 'Close thread' : 'Back'} onClick={onBack}><Icon d={pane ? CLOSE : BACK} /></button>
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
          <button type="button" className="btn" onClick={onBack}>Go back</button>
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
              {hasAnyReplies && (
                <button type="button" className="sorts-all" onClick={toggleAll}>
                  {expandAll ? 'Collapse all' : 'Expand all'}
                </button>
              )}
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
              ? kids.map((n) => <ThreadCard key={n.id} n={n} op={story?.by} open={isOpen(n.id)} onToggle={() => toggleOne(n.id)} />)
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
