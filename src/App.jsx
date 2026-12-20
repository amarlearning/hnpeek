import { useEffect, useRef, useState } from 'react';
import { FEEDS, FB, getJSON, fetchPosts, httpUrl } from './hn.js';
import { Icon, OUT, SUN, MOON, ROWS, CARDS, KEYB, CLOSE, INFO, DX, State, Skel } from './components/ui.jsx';
import Post, { CompactPost } from './components/Post.jsx';
import Discussion from './components/Discussion.jsx';
import About from './components/About.jsx';
import Dissected, { AiBadge } from './components/Dissected.jsx';

const PAGE = 12;

// index.html sets the starting theme; this flips it and remembers the choice.
const ThemeToggle = () => {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = localStorage.theme = next;
    setTheme(next);
  };
  return (
    <button type="button" className="tool" onClick={flip} title="Light or dark" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      <Icon d={theme === 'dark' ? SUN : MOON} />
    </button>
  );
};

const KEYS = [['j', 'Next story'], ['k', 'Previous story'], ['o', 'Open the link'], ['c', 'Open the comments'], ['Esc', 'Back to the feed'], ['?', 'Show or hide this list']];

// /item/<id> is the discussion page, /about the about page; anything else is the feed.
const itemFromPath = () => location.pathname === '/about' ? 'about' : Number(location.pathname.match(/^\/item\/(\d+)$/)?.[1]) || null;

export default function App() {
  const [feed, setFeed] = useState('topstories');
  const [compact, setCompact] = useState(localStorage.density === 'compact');
  const setDensity = (c) => { localStorage.density = c ? 'compact' : 'cards'; setCompact(c); };
  const [ids, setIds] = useState([]);
  const [shown, setShown] = useState(0); // ids consumed so far
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0); // bumping it reloads the feed
  const [online, setOnline] = useState(navigator.onLine);
  const [openId, setOpenId] = useState(itemFromPath);
  const feedScroll = useRef(0);

  useEffect(() => {
    const sync = () => setOpenId(itemFromPath());
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, []);
  // Coming back to the feed restores where the reader was.
  useEffect(() => { if (!openId) window.scrollTo(0, feedScroll.current); }, [openId]);

  const pickFeed = (k) => { setFeed(k); if (openId !== null) closeThread(); };
  const openPage = (path, page) => {
    if (openId === null) feedScroll.current = window.scrollY;
    history.pushState({ fromFeed: true }, '', path);
    setOpenId(page);
  };
  const openThread = (id) => openPage(`/item/${id}`, id);
  const wide = typeof openId === 'number'; // the discussion page uses the wider column
  const toAbout = (e) => { e.preventDefault(); if (openId !== 'about') openPage('/about', 'about'); };
  const closeThread = () => {
    if (history.state?.fromFeed) return history.back(); // popstate syncs the state
    history.pushState(null, '', '/');
    setOpenId(null);
  };
  const token = useRef(0); // drops results from a feed the user already left

  // Keyboard: j/k move the selection, o opens the link, c the comments, Esc goes back, ? shows the list.
  const [sel, setSel] = useState(-1);
  const [help, setHelp] = useState(false);
  useEffect(() => setSel(-1), [feed]);
  const onKey = useRef();
  onKey.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') return help ? setHelp(false) : openId !== null ? closeThread() : setSel(-1);
    if (e.key === '?' || (e.key === '/' && e.shiftKey)) return setHelp(!help);
    if (openId !== null || feed === 'dissected') return;
    const go = (i) => { setSel(i); document.querySelectorAll('main:not([hidden]) article')[i]?.scrollIntoView({ block: 'start' }); };
    if (e.key === 'j') {
      if (sel + 1 < posts.length) go(sel + 1);
      else if (!loading && shown < ids.length) loadPage(ids, shown, token.current);
    } else if (e.key === 'k') go(Math.max(sel - 1, 0));
    else if ((e.key === 'o' || e.key === 'c') && posts[sel]) {
      const { s } = posts[sel];
      const url = httpUrl(s.url);
      if (e.key === 'o' && url) window.open(url, '_blank', 'noopener');
      else openThread(s.id);
    } else return;
    e.preventDefault();
  };
  useEffect(() => {
    const h = (e) => onKey.current(e);
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, []);

  const loadPage = async (all, from, t) => {
    setLoading(true);
    try {
      const page = await fetchPosts(all.slice(from, from + PAGE));
      if (t !== token.current) return;
      setPosts((p) => [...p, ...page]);
      setShown(from + PAGE);
    } catch {
      if (t === token.current) setError(true);
    } finally {
      if (t === token.current) setLoading(false);
    }
  };

  useEffect(() => {
    const t = ++token.current;
    setIds([]); setPosts([]); setShown(0); setError(false); setLoading(feed !== 'dissected');
    if (feed === 'dissected') return;
    getJSON(`${FB}/${feed}.json`)
      .then((all) => {
        if (t !== token.current) return;
        if (!all?.length) return setLoading(false); // shows the empty state
        setIds(all);
        return loadPage(all, 0, t);
      })
      .catch(() => { if (t === token.current) { setError(true); setLoading(false); } });
  }, [feed, retry]);

  // A failed first load reloads the feed; a failed Load more retries just that page.
  const tryAgain = () => {
    if (!posts.length) return setRetry((r) => r + 1);
    setError(false);
    loadPage(ids, shown, token.current);
  };
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (online && error) tryAgain(); }, [online]);

  const stories = posts.map((p) => p.s);
  return (
    <>
      {/* Tier 1: brand and tools. Tier 2: the feeds (a bottom bar on phones) plus the layout switch. Both line up with the page column. */}
      <header className={wide ? 'bar wide' : 'bar'}>
        <div className="bar-in">
          <a className="mark" href="/"><i aria-hidden="true" /><span>HNPeek</span></a>
          <div className="tools">
            <a className="tool" href="/about" aria-label="About HNPeek" title="About" aria-current={openId === 'about' ? 'page' : undefined} onClick={toAbout}><Icon d={INFO} /></a>
            <button type="button" className="tool kbd-btn" aria-label="Keyboard shortcuts" aria-expanded={help} title="Keyboard shortcuts (?)" onClick={() => setHelp(!help)}><Icon d={KEYB} /></button>
            <ThemeToggle />
            <a className="tool" href="https://news.ycombinator.com" target="_blank" rel="noopener" aria-label="Open Hacker News" title="Hacker News"><Icon d={OUT} /></a>
          </div>
        </div>
      </header>
      <nav className={wide ? 'feeds wide' : 'feeds'} aria-label="Feeds">
        <div className="pills">
          <button type="button" className="fp dx-pill" aria-current={feed === 'dissected'} onClick={() => pickFeed('dissected')}>
            <Icon d={DX} />
            <span className="dx-word">Dissected
              {/* hand-drawn underline so the one AI section gets noticed */}
              <svg className="squiggle" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength="1" d="M2 6 C 12 2, 22 9, 34 5 S 55 2, 66 6 S 86 9, 98 4" />
                <path pathLength="1" d="M6 8 C 20 5, 40 10, 58 7 S 82 5, 95 7" />
              </svg>
            </span>
            <AiBadge />
          </button>
          {FEEDS.map((f) => (
            <button key={f.key} type="button" className="fp" aria-current={f.key === feed} onClick={() => pickFeed(f.key)}><Icon d={f.icon} /><span>{f.label}</span></button>
          ))}
        </div>
        {openId === null && feed !== 'dissected' && (
          <div className="feeds-row">
            <h1 className="feed-name">{feed === 'topstories' ? 'Top stories' : FEEDS.find((f) => f.key === feed)?.label}</h1>
            <div className="seg" role="group" aria-label="Layout">
              <button type="button" aria-pressed={!compact} onClick={() => setDensity(false)}><Icon d={CARDS} />Cards</button>
              <button type="button" aria-pressed={compact} onClick={() => setDensity(true)}><Icon d={ROWS} />Compact</button>
            </div>
          </div>
        )}
      </nav>

      <main className="panel" aria-live="polite" hidden={openId !== null}>
        {feed === 'dissected' && <Dissected onOpen={openThread} />}
        {posts.map(({ s, top }, i) => compact
          ? <CompactPost key={s.id} s={s} sel={i === sel} onOpen={() => openThread(s.id)} />
          : <Post key={s.id} s={s} top={top} sel={i === sel} onOpen={() => openThread(s.id)} />)}
        {loading && Array.from({ length: 3 }, (_, i) => <Skel key={i} kind={compact ? 'row' : 'card'} />)}
        {error && (online
          ? <State title="Couldn’t reach Hacker News"><span>The HN API didn’t answer. Your connection may be down, or HN is having a moment.</span><button type="button" className="btn" onClick={tryAgain}>Try again</button></State>
          : <State title="You’re offline"><span>{posts.length ? 'Stories you already loaded stay here. ' : ''}HNPeek tries again when you’re back online.</span></State>)}
        {feed !== 'dissected' && !loading && !error && !ids.length && <State title="Nothing here right now"><span>Hacker News sent an empty list. Try another feed.</span></State>}
        {!loading && !error && shown < ids.length && <div className="more"><button type="button" className="btn" onClick={() => loadPage(ids, shown, token.current)}>Load more stories</button></div>}
      </main>

      {help && (
        <aside className="keys" aria-label="Keyboard shortcuts">
          <div className="keys-head"><b>Keyboard shortcuts</b><button type="button" className="x" aria-label="Close" onClick={() => setHelp(false)}><Icon d={CLOSE} /></button></div>
          <ul>{KEYS.map(([k, l]) => <li key={k}><kbd>{k}</kbd>{l}</li>)}</ul>
        </aside>
      )}

      {openId === 'about' && <main className="panel"><About onBack={closeThread} /></main>}

      {typeof openId === 'number' && (
        <main className="panel wide">
          <Discussion key={openId} id={openId} known={stories.find((s) => s.id === openId)} onBack={closeThread} />
        </main>
      )}
    </>
  );
}
