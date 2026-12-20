import { useEffect, useRef, useState } from 'react';
import { FEEDS, FB, getJSON, fetchPosts, httpUrl } from './hn.js';
import { Icon, OUT, SUN, MOON, ROWS, CARDS, KEYB, CLOSE } from './components/ui.jsx';
import Post, { CompactPost } from './components/Post.jsx';
import Discussion from './components/Discussion.jsx';
import About from './components/About.jsx';
import Dissected, { AiBadge } from './components/Dissected.jsx';

const PAGE = 12;
const ApiError = () => <div className="err"><b>Couldn’t reach the Hacker News API.</b>Check your connection, then reload the page.</div>;

// index.html sets the starting theme; this flips it and remembers the choice.
const ThemeToggle = () => {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = localStorage.theme = next;
    setTheme(next);
  };
  return (
    <button type="button" className="theme" onClick={flip} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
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
        if (!all?.length) throw new Error('empty feed');
        setIds(all);
        return loadPage(all, 0, t);
      })
      .catch(() => { if (t === token.current) { setError(true); setLoading(false); } });
  }, [feed]);

  const stories = posts.map((p) => p.s);
  return (
    <>
      <header className="bar">
        <a className="mark" href="/"><i aria-hidden="true" /><span>HNgram</span></a>
        <nav className="tabs" aria-label="Feeds">
          <button type="button" className="tab dx-tab" aria-current={feed === 'dissected'} onClick={() => pickFeed('dissected')}>
            Dissected<AiBadge />
            {/* hand-drawn underline so the one AI section gets noticed */}
            <svg className="squiggle" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="1" d="M2 6 C 12 2, 22 9, 34 5 S 55 2, 66 6 S 86 9, 98 4" />
              <path pathLength="1" d="M6 8 C 20 5, 40 10, 58 7 S 82 5, 95 7" />
            </svg>
          </button>
          {FEEDS.map((f) => (
            <button key={f.key} type="button" className="tab" aria-current={f.key === feed} onClick={() => pickFeed(f.key)}>{f.label}</button>
          ))}
        </nav>
        <div className="bar-end">
          <button type="button" className="theme kbd-btn" aria-label="Keyboard shortcuts" aria-expanded={help} title="Keyboard shortcuts (?)" onClick={() => setHelp(!help)}><Icon d={KEYB} /></button>
          <a className="bar-link about-link" href="/about" aria-current={openId === 'about' ? 'page' : undefined} onClick={toAbout}>About</a>
          <ThemeToggle />
          <a className="bar-link" href="https://news.ycombinator.com" target="_blank" rel="noopener">Hacker News<Icon d={OUT} /></a>
        </div>
      </header>

      <main className="panel" aria-live="polite" hidden={openId !== null}>
        {feed === 'dissected' && <Dissected onOpen={openThread} />}
        {feed !== 'dissected' && (
          <div className="feed-head">
            <h1>{feed === 'topstories' ? 'Top stories' : FEEDS.find((f) => f.key === feed)?.label}</h1>
            <div className="seg" role="group" aria-label="Layout">
              <button type="button" aria-pressed={!compact} onClick={() => setDensity(false)}><Icon d={CARDS} />Cards</button>
              <button type="button" aria-pressed={compact} onClick={() => setDensity(true)}><Icon d={ROWS} />Compact</button>
            </div>
          </div>
        )}
        {posts.map(({ s, top }, i) => compact
          ? <CompactPost key={s.id} s={s} sel={i === sel} onOpen={() => openThread(s.id)} />
          : <Post key={s.id} s={s} top={top} sel={i === sel} onOpen={() => openThread(s.id)} />)}
        {loading && Array.from({ length: 3 }, (_, i) => <div key={i} className="skel" aria-hidden="true" />)}
        {error && <ApiError />}
        {!loading && !error && shown < ids.length && <div className="more"><button type="button" className="btn" onClick={() => loadPage(ids, shown, token.current)}>Load more stories</button></div>}
        <a className="feed-foot" href="/about" onClick={toAbout}>About HNgram</a>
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
