import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { clean, hasTeardown, item, nextArgument, plain, size, sortComments, tree, valid, SORTS } from '../hn.js';
import { Avatar, Icon, UP, BUBBLE, BACK, CLOSE, OUT, REPLY, EASE, AiBadge, Logo, Face, State, Skel } from './ui.jsx';
import { Ago, Byline, Save, Share, Title, Who } from './Post.jsx';

// Indentation stops growing after this depth (fewer levels on phones, in CSS), so deep threads stay readable.
// Past it replies line up (.flat), so each one names who it answers (.c-to).
const CAP = 10;

const hasComment = (n, targetId) => {
  if (!n || !targetId) return false;
  if (n.id === targetId) return true;
  return (n.children || []).some((c) => hasComment(c, targetId));
};

// A link that opens inside HNPeek; Cmd, Ctrl and Shift clicks keep opening tabs and windows.
const here = (go) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(); };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scroller = (el) => el.closest('.pane .disc-body') || window;
const barEnd = () => document.querySelector('.sorts')?.getBoundingClientRect().bottom ?? 60; // the sticky bar the comments scroll under

// Opens or closes replies (change) inside the given comments. The comment at the top of the screen stays where it is,
// or moves down under the bar if its start was already scrolled past; each one in view eases to its new height
// while what it showed before (a copy) fades out and the new part fades in.
const ease = (els, change) => {
  const seen = els.map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.bottom > barEnd() && box.top < innerHeight)
    .map((s) => {
      s.el.querySelector(':scope > .ghost')?.remove();
      return { ...s, had: new Set(s.el.children), ghost: still() ? null : s.el.cloneNode(true) };
    });
  flushSync(change);
  if (!seen.length) return;
  const top = Math.max(seen[0].box.top, barEnd() + 12);
  scroller(seen[0].el).scrollBy({ top: seen[0].el.getBoundingClientRect().top - (seen[0].box.top < barEnd() ? top : seen[0].box.top), behavior: 'instant' });
  if (still()) return;
  seen.map((s) => {
    s.el.getAnimations().forEach((a) => a.cancel());
    return { ...s, now: s.el.offsetHeight };
  }).forEach(({ el, box, had, ghost, now }) => {
    const cap = Math.min(box.height, now) + innerHeight; // past the screen's end nobody sees it move
    [...el.children].filter((k) => !had.has(k)).forEach((k) => k.animate({ opacity: [0, 1] }, { duration: 350, easing: EASE }));
    ghost.classList.add('ghost');
    ghost.removeAttribute('id');
    ghost.inert = true;
    ghost.style.width = `${box.width}px`;
    el.append(ghost);
    ghost.animate({ opacity: [1, 0] }, { duration: 200, easing: 'ease-out', fill: 'forwards' });
    el.animate({ height: [`${Math.min(box.height, cap)}px`, `${Math.min(now, cap)}px`], overflowY: ['clip', 'clip'] }, { duration: 350, easing: EASE })
      .finished.then(() => ghost.remove(), () => ghost.remove());
  });
};

// Nested reply node inside an expanded top-level thread. Clicking the fold button or guide rail collapses its branch.
const Node = ({ n, op, to, depth = 1 }) => {
  const [folded, setFolded] = useState(false);
  const box = useRef(null);
  const fold = (v) => () => ease([box.current], () => setFolded(v));
  const kids = (n.children || []).filter(valid);
  const count = size(n);
  const isOp = n.author === op;
  if (folded) {
    const total = count + 1;
    return (
      <div className="c" id={`c${n.id}`} ref={box}>
        <button type="button" className="c-folded" aria-expanded="false" onClick={fold(false)}>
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
    <div className="c" id={`c${n.id}`} ref={box}>
      <div className="c-head">
        <Avatar name={n.author} small />
        <Who name={n.author} op={isOp} time={n.created_at_i} />
        <div className="c-tools">
          <a className="c-reply" href={`https://news.ycombinator.com/item?id=${n.id}`} target="_blank" rel="noopener">
            <Icon d={REPLY} /><span>Reply on HN</span>
          </a>
          <button type="button" className="fold" aria-expanded="true" onClick={fold(true)}>
            – {count > 0 ? `${count} ${count === 1 ? 'reply' : 'replies'}` : 'fold'}
          </button>
        </div>
      </div>
      {to && <p className="c-to">Replying to {to}</p>}
      {/* clean() keeps only p, blockquote.q, i, pre, code and http(s) links */}
      <div className="text" dangerouslySetInnerHTML={{ __html: clean(n.text) }} />
      {kids.length > 0 && (
        <div className={`branch${depth + 1 >= 3 ? ' d3' : ''}${depth + 1 >= CAP ? ' flat' : ''}`}>
          {depth + 1 < CAP && (
            <button type="button" className="rail-hit" aria-label={`Collapse ${n.author}'s branch`} title="Click line to collapse branch" onClick={fold(true)} />
          )}
          <div className="branch-kids">
            {kids.map((k) => <Node key={k.id} n={k} op={op} to={n.author} depth={depth + 1} />)}
          </div>
        </div>
      )}
    </div>
  );
};

// Top-level comment card (Option C: Top-Level First). Shows the main comment + a 1-line top-reply preview;
// clicking "View all N replies" expands the nested conversation inline.
export const ThreadCard = ({ n, op, open, onToggle }) => {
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

// The discussion page at /item/<id>: the post, then top-level comment cards with expandable replies.
// pane: shown beside the feed in the desktop app, where the pane scrolls instead of the window.
// onBrief opens the thread's teardown, onOpen another thread; read and hidden keep the next one new to the reader.
export default function Discussion({ id, known, saved = false, onSave, onBack, onBrief, onOpen, read, hidden, pane = false }) {
  const [story, setStory] = useState(known); // undefined: loading, null: missing
  const [t, setT] = useState(null); // comment tree. null: loading, false: failed
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0); // bumping it refetches the tree
  const [sort, setSort] = useState('top');
  const [openMap, setOpenMap] = useState({}); // top-level comment id -> boolean
  const [expandAll, setExpandAll] = useState(false);
  const [brief, setBrief] = useState(false); // it has a teardown
  const [next, setNext] = useState(null); // the story offered after the last comment
  const root = useRef(null);
  const onHN = `https://news.ycombinator.com/item?id=${id}`;

  useEffect(() => {
    if (!known || !known.kids) item(id).then((s) => (s && !s.deleted && !s.dead ? setStory(s) : !known && setStory(null)), () => {});
  }, [id]);
  useEffect(() => { ((pane && root.current?.querySelector('.disc-body')) || window).scrollTo(0, 0); }, [id, pane]);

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
    let live = true;
    if (story) hasTeardown(story).then((v) => live && setBrief(v));
    return () => { live = false; };
  }, [story?.id]);
  useEffect(() => {
    let live = true;
    if (t) nextArgument(id, read, hidden).then((s) => live && setNext(s));
    return () => { live = false; };
  }, [t]);

  useEffect(() => {
    if (story?.title) document.title = `${story.title} · HNPeek`;
    return () => { document.title = 'HNPeek'; };
  }, [story?.title]);

  const kids = t ? sortComments(t, story || {}, sort) : [];
  const hasAnyReplies = kids.some((n) => size(n) > 0);
  const isOpen = (cid) => (cid in openMap ? openMap[cid] : expandAll);
  const toggleOne = (cid) => ease([document.getElementById(`c${cid}`)], () => setOpenMap((m) => ({ ...m, [cid]: !(cid in m ? m[cid] : expandAll) })));
  const toggleAll = () => ease([...root.current.querySelectorAll('.thread')], () => {
    setExpandAll(!expandAll);
    setOpenMap({});
  });
  // The white button glides to the new sort and the comments fade in, from the first one if the bar was already stuck.
  const pickSort = (k) => {
    if (k === sort) return;
    const pill = () => root.current.querySelector('.seg-pill');
    const was = pill().getBoundingClientRect();
    flushSync(() => setSort(k));
    const list = root.current.querySelector('.threads');
    const past = list.getBoundingClientRect().top - barEnd();
    if (past < 0) scroller(list).scrollBy({ top: past, behavior: 'instant' });
    if (still()) return;
    const now = pill().getBoundingClientRect();
    pill().animate({ left: [`${was.left - now.left}px`, '0px'], width: [`${was.width}px`, `${now.width}px`] }, { duration: 400, easing: EASE });
    list.animate({ opacity: [0, 1] }, { duration: 350, easing: 'ease-out' });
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
    el.closest('.thread')?.getAnimations().forEach((a) => a.finish()); // its final height, so the scroll lands right
    el.classList.add('hl');
    requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [t, openMap]);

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
      <div className="disc-body">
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
                {brief && <a className="brief" href={`/dissected/${id}`} onClick={here(onBrief)}><Logo />Short on time?<AiBadge /></a>}
                {onSave && <Save m={{ saved, onSave }} className="act save hide" />}
              </div>
            </div>
          ) : t === null && <div className="op"><Skel kind="op" /></div>}
          {kids.length > 0 && (
            <div className="sorts">
              <div className="seg" role="group" aria-label="Sort comments">
                {SORTS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === sort} onClick={() => pickSort(k)}>{k === sort && <i className="seg-pill" />}{l}</button>)}
              </div>
              {hasAnyReplies && (
                <button type="button" className="sorts-all" onClick={toggleAll}>
                  {expandAll ? 'Collapse all' : 'Expand all'}
                </button>
              )}
            </div>
          )}
          <div className="threads">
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
            {t && next && (
              <a className="upnext" href={`/item/${next.id}`} onClick={here(() => onOpen(next.id))}>
                <Face mood="mad" />
                <span><small>Next big argument · {next.descendants} comments</small><b>{next.title}</b></span>
                <i aria-hidden="true">→</i>
              </a>
            )}
          </div>
        </>
      )}
      </div>
    </section>
  );
}
