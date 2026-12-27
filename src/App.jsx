import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FEEDS, PICKS, withPick, buildOf, feedIds, fetchPosts, newCount, tree, httpUrl, domainOf, BLANK, isSearch, searchIds, searchFromQuery, searchToQuery, feedFromQuery, readList, editList } from './hn.js';
import { Logo, RewindEyes, Eyes, Icon, ROWS, CARDS, CLOSE, DX, BOOKMARK, SHARE, Vote, AiBadge, ErrorBoundary, Face, GitHub, State, Skel, fly, fold, inView, still } from './components/ui.jsx';
import { lookOf } from './components/Holiday.jsx';
import Post, { CompactPost } from './components/Post.jsx';
import Search from './components/Search.jsx';
import Menu from './components/Menu.jsx';
import Hint from './components/Hint.jsx';
import InstallBar, { InstallPill, standalone } from './components/InstallBar.jsx';
import Nudge from './components/Nudge.jsx';
import { addSplash } from './splash.js';
import { REPO, failed, track, watchLinks } from './track.js';

// A page in its own file. Once that file is here the page opens at once; going through lazy() even then
// makes React hold the placeholder for 300 ms. The choice is kept per mount so a page never remounts mid-read.
const page = (load, name = 'default') => {
  let ready;
  const get = () => load().then((m) => { ready = m[name]; return { default: ready }; });
  const Lazy = lazy(get);
  const Page = (props) => { const [C] = useState(() => ready ?? Lazy); return <C {...props} />; };
  Page.load = () => get().catch(() => {});
  return Page;
};
const Discussion = page(() => import('./components/Discussion.jsx'));
const About = page(() => import('./components/About.jsx'));
const GetApp = page(() => import('./components/GetApp.jsx'));
const Settings = page(() => import('./components/Settings.jsx'));
const Rewind = page(() => import('./components/Rewind.jsx'));
const Dissected = page(() => import('./components/Dissected.jsx'));
const DissectedItem = page(() => import('./components/Dissected.jsx'), 'DissectedItem');
const Shared = page(() => import('./components/Shared.jsx'));
const NotFound = page(() => import('./components/NotFound.jsx'));
// A deploy removes the old page files, so a window left open fetches them all early and never needs them again.
const loadPages = () => [Discussion, About, GetApp, Settings, Rewind, Dissected, DissectedItem, Shared, NotFound].forEach((p) => p.load());

// The page this address opens: main.jsx waits for its file when the server already sent the page's text, and prerender.mjs draws it.
export const loadOpened = () => {
  const p = itemFromPath() ?? pathNow(); // the feeds have no page of their own
  return ({ '/dissected': Dissected, about: About, rewind: Rewind }[p] || (String(p).startsWith('dissected:') ? DissectedItem : null))?.load();
};

// Feed paging: show 15 fast, auto-load up to 30 (1 full HN page) on scroll, then let the reader reach the footer with a "Load more stories" button.
const HEAD = 5, FIRST = 15, NEXT = 20, AHEAD = 10, AUTO_MAX = 30;
const SWR_MAX = 600_000;
// The installed app on a computer (its own window, with a mouse). Browser tabs, phones and tablets are never "the app" here.
// It can change while open: installing moves the tab into the app's window without a reload, and "Open in Chrome" moves it back.
const APP_WINDOW = matchMedia('(display-mode: standalone) and (hover: hover) and (pointer: fine), (display-mode: window-controls-overlay)');
const DESK = APP_WINDOW.matches || matchMedia('(hover: hover) and (pointer: fine)').matches; // a computer, in the app or a browser: gets the reading pane
// A story's place on screen (the first one in view if that one isn't), and keeping it there while the feed changes width.
const holdRow = (i) => {
  if (scrollY < 200) return null; // at the top the feed's own header stays put instead
  const rows = [...document.querySelectorAll('main:not([hidden]):not(.pane) article')].map((el) => ({ el, top: el.getBoundingClientRect().top, end: el.getBoundingClientRect().bottom }));
  const inView = (r) => r && r.end > 60 && r.top < innerHeight;
  return inView(rows[i]) ? rows[i] : rows.find(inView) || null;
};
const keepRow = ({ el, top }) => {
  const until = performance.now() + 450; // just past the .35s the feed takes (style.css)
  let raf;
  const stop = () => cancelAnimationFrame(raf);
  const step = () => {
    if (!el.offsetParent) return;
    window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' });
    if (performance.now() < until) raf = requestAnimationFrame(step);
  };
  step();
  ['wheel', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, stop, { once: true, passive: true })); // the reader scrolls: let go
  return stop;
};
const rowOf = (id) => document.querySelector(`main:not([hidden]):not(.pane) .title-link[href="/item/${id}"]`)?.closest('article');
const ROOMY = matchMedia('(min-width: 1360px)'); // enough width for the feed plus a reading pane
const LOOK = lookOf(new Date(), Math.random()); // the logo's holiday dress: a new pick on every load
const STALE = 600_000; // coming back to the window after this long checks for new stories
const BUILD = buildOf(document.head?.innerHTML || ''); // the version this window is running; only installed apps check for a newer one, phones included
const readSwr = (k) => {
  try {
    const v = JSON.parse(sessionStorage.getItem('swr:' + k) || 'null');
    return v && Date.now() - v.at < SWR_MAX ? v.posts : null;
  } catch { return null; }
};
const writeSwr = (k, list) => {
  try { sessionStorage.setItem('swr:' + k, JSON.stringify({ at: Date.now(), posts: list.slice(0, FIRST) })); } catch {}
};

// /item/<id> is the discussion page, /about, /install, /settings and /rewind their pages; / is the feed, /dissected the feed with Dissected open; anything else is 404.
const PAGES = ['/about', '/install', '/settings', '/rewind', '/share'];
const pathNow = () => location.pathname.replace(/\/+$/, '') || '/';
const itemFromPath = () => {
  const p = pathNow();
  if (p === '/time-machine') { history.replaceState(history.state, '', '/rewind'); return 'rewind'; } // the page's old name
  if (p === '/' || p === '/dissected') return null;
  if (/^\/rewind\/(gems|predictions)$/.test(p)) return 'rewind'; // Rewind's tabs
  if (PAGES.includes(p)) return p.slice(1);
  const dm = p.match(/^\/dissected\/(\d+)$/);
  if (dm) return `dissected:${dm[1]}`;
  const m = p.match(/^\/item\/(\d+)$/);
  return m ? Number(m[1]) : '404';
};

// Preferences live in localStorage only: start feed, last feed, layout, theme, hidden sites,
// saved stories and read story ids. Nothing syncs between devices.
const FEED_KEYS = ['dissected', 'saved', ...FEEDS.map((f) => f.key)];
const initialSearch = () => (location.pathname === '/' ? searchFromQuery(location.search) : BLANK);
const startFeed = () => {
  if (pathNow() === '/dissected') return 'dissected';
  const k = localStorage.start && localStorage.start !== 'last' ? localStorage.start : localStorage.feed;
  const base = FEED_KEYS.includes(k) ? k : 'topstories';
  return isSearch(initialSearch()) ? feedFromQuery(location.search) : base; // a search link opens the feed it names, not the reader's last one
};
// A first visit starts on Cards, so the comments are on the first screen, and keeps it. Readers from before this who
// never touched the switch stay on Compact. (InstallBar.jsx has already counted this visit.)
const NEWCOMER = !localStorage.density && !(+localStorage.visits > 1);
if (NEWCOMER) localStorage.density = 'cards';

const feedLabel = (k) => FEEDS.find((x) => x.key === k)?.label || k; // for the events

export default function App() {
  const [feed, setFeed] = useState(startFeed);
  const [start, setStartS] = useState(localStorage.start || 'last');
  const setStart = (v) => { localStorage.start = v; setStartS(v); };
  const [themePref, setThemePref] = useState(localStorage.theme || 'system');
  // index.html sets the starting theme; App keeps the choice ('system', 'light' or 'dark').
  const setTheme = (p) => {
    if (p !== themePref) track('Theme changed', { theme: p });
    if (p === 'system') localStorage.removeItem('theme'); else localStorage.theme = p;
    document.documentElement.dataset.theme = p === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p;
    setThemePref(p);
  };
  const dark = document.documentElement.dataset.theme === 'dark';
  const [APP, setApp] = useState(APP_WINDOW.matches);
  useEffect(() => {
    const on = () => setApp(APP_WINDOW.matches);
    APP_WINDOW.addEventListener('change', on);
    return () => APP_WINDOW.removeEventListener('change', on);
  }, []);
  useEffect(watchLinks, []);
  // Came in through an icon shortcut or a link shared from HNPeek (?via=, or a shared score). The mark leaves the address at once.
  const [via] = useState(() => { const p = new URLSearchParams(location.search); return p.get('via') || (p.has('score') ? 'share' : ''); });
  useEffect(() => {
    if (!/^(share|shortcut)$/.test(via)) return;
    track('Arrived', { by: via });
    const u = new URL(location.href);
    u.searchParams.delete('via');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  }, []);
  useEffect(() => { // once per window: how many read in the installed app
    if (!(APP || standalone()) || sessionStorage.inapp) return;
    sessionStorage.inapp = '1';
    track('Opened as an app');
  }, [APP]);
  // App only: the title bar takes the page color, so it follows the reader's choice and not just the system's.
  useEffect(() => {
    if (!APP) return;
    const page = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
    document.querySelectorAll('meta[name=theme-color]').forEach((m) => { m.content = page; });
  }, [dark, APP]);
  // App only: on System, follow the computer when it switches (the window can stay open for days).
  const [, repaint] = useState(0);
  useEffect(() => {
    if (!APP || themePref !== 'system') return;
    const m = matchMedia('(prefers-color-scheme: dark)');
    const on = () => { setTheme('system'); repaint((n) => n + 1); };
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [themePref, APP]);
  const [hidden, setHiddenS] = useState(() => readList('hidden'));
  const [saved, setSavedS] = useState(() => readList('saved')); // newest first
  const [savedFilter, setSavedFilter] = useState('all'); // 'all' | 'unread' on Saved
  const [undo, setUndo] = useState(null); // { kind: 'hide', d } | { kind: 'unsave', id, idx }
  // Stories leaving the list (hidden, unsaved) are gone at once in the data; the ones on screen stay drawn until they have folded shut.
  const [leaving, setLeaving] = useState([]);
  const foldAway = (gone) => {
    const now = still() ? [] : gone.filter((id) => inView(rowOf(id)));
    if (!now.length) return;
    setLeaving((v) => [...v, ...now]);
    Promise.allSettled(now.map((id) => fold(rowOf(id), true).finished)).then(() => setLeaving((v) => v.filter((id) => !now.includes(id))));
  };
  const toggleSave = (id) => {
    if (!saved.includes(id)) track('Story saved');
    if (feed === 'saved' && saved.includes(id)) foldAway([id]);
    if (feed === 'saved' && saved.includes(id)) setUndo({ kind: 'unsave', id, idx: Math.max(0, readList('saved').indexOf(id)) });
    // save or unsave by what this window shows, whatever another tab has done since
    setSavedS(editList('saved', (v) => (saved.includes(id) ? v.filter((x) => x !== id) : [id, ...v.filter((x) => x !== id)])));
  };
  const [read, setReadS] = useState(() => new Set(readList('read')));
  // ponytail: keeps the last 2000 read ids; older stories just stop looking read.
  const markRead = (more) => setReadS(new Set(editList('read', (r) => [...new Set([...r, ...more])].slice(-2000))));
  const setHidden = (change) => setHiddenS(editList('hidden', change));
  // Another tab changed a list (key null: it cleared everything): show the same here.
  useEffect(() => {
    const on = ({ key }) => {
      if (key === 'saved' || key === null) setSavedS(readList('saved'));
      if (key === 'read' || key === null) setReadS(new Set(readList('read')));
      if (key === 'hidden' || key === null) setHiddenS(readList('hidden'));
    };
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  }, []);
  const fromSite = (d) => posts.filter(({ s }) => domainOf(s.url || '') === d).map(({ s }) => s.id);
  const hide = (d) => { track('Site hidden'); foldAway(fromSite(d)); setHidden((h) => [...new Set([...h, d])]); setUndo({ kind: 'hide', d }); };
  // Undo: the stories fold open again, and the icon flies back down (hide) or up once more (save).
  const opening = useRef(null);
  const undoIt = () => {
    track('Undo', { what: undo.kind });
    if (undo.kind === 'hide') {
      opening.current = fromSite(undo.d);
      setHidden((h) => h.filter((x) => x !== undo.d));
    } else {
      opening.current = [undo.id];
      setSavedS(editList('saved', (v) => (v.includes(undo.id) ? v : [...v.slice(0, undo.idx), undo.id, ...v.slice(undo.idx)])));
    }
    setUndo(null);
  };
  useLayoutEffect(() => {
    const rows = (opening.current || []).map(rowOf).filter(Boolean);
    opening.current = null;
    const seen = still() ? [] : rows.filter(inView);
    rows.forEach((el) => { el.inert = false; });
    if (!seen.length) return;
    if (feed === 'saved') fly(seen[0].querySelector('.save, .crow-save'), 'to-saved');
    else fly(seen[0].querySelector('.crow-hide'), 'to-hidden', true);
    seen.forEach((el) => fold(el, false));
  }, [hidden, saved]);
  // Mark all read: the orange dots pop one after another, then the titles go grey.
  const readAll = () => {
    track('Saved marked read');
    const dots = still() ? [] : [...list.current.querySelectorAll('.unread')].filter(inView);
    const done = () => { if (savedFilter === 'unread') foldAway(posts.map(({ s }) => s.id)); markRead(saved); };
    if (!dots.length) return done();
    Promise.allSettled(dots.map((el, i) => el.animate(
      [{ transform: 'none' }, { transform: 'scale(1.8)', width: '8px', marginRight: '7px', offset: .4 }, { transform: 'scale(0)', width: '0px', marginRight: '0px' }],
      { duration: 280, delay: i * 50, easing: 'ease-out', fill: 'forwards' }).finished)).then(done);
  };
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 5000); return () => clearTimeout(t); }, [undo]);
  // Search: f follows the inputs; q is the settled copy (300ms) that drives fetching and URL sync.
  const [f, setF] = useState(initialSearch);
  const [q, setQ] = useState(initialSearch);
  useEffect(() => { const t = setTimeout(() => setQ(f), 300); return () => clearTimeout(t); }, [f]);
  const fKey = JSON.stringify(f);
  const qKey = JSON.stringify(q);
  const settling = fKey !== qKey;
  const searching = isSearch(q);
  // Counts that search, a filter or a pick was used, once each until it's cleared. Never the words or the site.
  const lastQ = useRef(q);
  useEffect(() => {
    const was = lastQ.current;
    lastQ.current = q;
    if (q.pick) { if (q.pick !== was.pick) track('Pick opened', { pick: q.pick }); return; }
    if (q.q.trim() && !was.q.trim()) track('Searched');
    const by = ['site', 'points', 'comments', 'sort', 'days'].find((k) => q[k] !== BLANK[k] && was[k] === BLANK[k]); // days last: the others bring it along
    if (by) track('Filter used', { filter: by });
  }, [qKey]);
  const searchRef = useRef(null);
  const [compact, setCompact] = useState(localStorage.density !== 'cards');
  const setDensity = (c) => { if (c !== compact) track('Layout changed', { layout: c ? 'compact' : 'cards' }); localStorage.density = c ? 'compact' : 'cards'; setCompact(c); };
  // Switching layout: the new list fades in while the switch glides, instead of popping.
  const list = useRef(null);
  const drawn = useRef(compact);
  useLayoutEffect(() => {
    if (drawn.current === compact) return;
    drawn.current = compact;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) list.current.animate({ opacity: [0, 1] }, { duration: 350, easing: 'ease-out' });
  }, [compact]);
  const [ids, setIds] = useState([]);
  const [shown, setShown] = useState(0); // ids consumed so far
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(feed !== 'dissected'); // Dissected loads its own list
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0); // bumping it reloads the feed
  const [online, setOnline] = useState(navigator.onLine);
  const [openId, setOpenId] = useState(itemFromPath);
  // On computers, a story opened from a feed gets a reading pane beside it (the history entry remembers that), if the window is wide enough.
  const [roomy, setRoomy] = useState(ROOMY.matches);
  useEffect(() => {
    if (!DESK) return;
    const on = () => setRoomy(ROOMY.matches);
    ROOMY.addEventListener('change', on);
    return () => ROOMY.removeEventListener('change', on);
  }, []);
  const split = DESK && roomy && typeof openId === 'number' && feed !== 'dissected' && !!history.state?.pane;
  const splitRef = useRef(false);
  const resized = splitRef.current !== split; // the pane is opening or closing
  splitRef.current = split;
  const onFeed = openId === null || split; // the feed is on screen
  const [showTop, setShowTop] = useState(false);
  const [upvoted, setUpvoted] = useState(false);
  const feedScroll = useRef(0);
  const feedNow = useRef(feed);
  feedNow.current = feed;
  const backTo = useRef(0); // how far down the feed that Back returns to was

  useEffect(() => {
    const sync = () => {
      const next = itemFromPath();
      setOpenId(next);
      if (next === null && !splitRef.current) { // closing the pane keeps the search as it is now
        const s = searchFromQuery(location.search);
        setF(s); setQ(s);
      }
      // Each history entry remembers its feed, so Back and Forward go between feeds too.
      const s = searchFromQuery(location.search);
      const k = history.state?.feed || (next !== null ? '' : pathNow() === '/dissected' ? 'dissected' : isSearch(s) ? feedFromQuery(location.search) : '');
      if (k && k !== feedNow.current) {
        localStorage.feed = k;
        backTo.current = history.state?.y || 0;
        feedScroll.current = 0;
        setFeed(k);
        if (next === null) window.scrollTo(0, 0);
      }
    };
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, []);
  // Installed app already open: an icon shortcut or a link from another app opens in this window, without a reload.
  // Starting it from its plain icon only brings the window forward, where the reader left it.
  const [launches, setLaunches] = useState(0);
  useEffect(() => window.launchQueue?.setConsumer(({ targetURL }) => {
    const to = targetURL && new URL(targetURL);
    const by = to && to.searchParams.get('via');
    if (by) to.searchParams.delete('via');
    if (!to || to.origin !== location.origin || to.href === location.href || (to.pathname === '/' && !to.search)) return;
    if (by === 'shortcut') track('Arrived', { by });
    feedScroll.current = splitRef.current || itemFromPath() === null ? window.scrollY : feedScroll.current;
    history.pushState({ inApp: true }, '', to.pathname + to.search + to.hash);
    const next = itemFromPath();
    if (next === null) {
      const s = searchFromQuery(to.search);
      feedScroll.current = 0;
      setF(s); setQ(s); setFeed(pathNow() === '/dissected' ? 'dissected' : feedFromQuery(to.search));
      window.scrollTo(0, 0);
    }
    setOpenId(next);
    setLaunches((n) => n + 1); // Rewind and /share read the address when they open, so they open anew
  }), []);
  // Keep settled search/filters in the URL so searches can be refreshed or shared.
  useEffect(() => {
    if (onFeed && history.state?.feed !== feed) history.replaceState({ ...history.state, feed }, '');
    if (openId !== null || feed === 'dissected') return;
    const next = '/' + (feed === 'saved' ? '' : searchToQuery(q, feed));
    if (location.pathname + location.search !== next) history.replaceState(history.state, '', next);
  }, [qKey, openId, feed]);
  useEffect(() => {
    const onScroll = () => { setShowTop(window.scrollY > 500); if (splitRef.current) feedScroll.current = window.scrollY; };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  // Back on an earlier feed: down to where it was. If the stories here don't reach that far yet, as far as they go,
  // which loads the next ones; then on from there, unless the reader has started scrolling.
  useLayoutEffect(() => {
    const y = backTo.current;
    if (!y || !posts.length) return;
    const far = Math.min(y, document.documentElement.scrollHeight - innerHeight);
    feedScroll.current = far;
    if (onFeed) window.scrollTo(0, far);
    if (far < y && posts.length < AUTO_MAX) return;
    // There. Hold it for a moment: the browser puts the page where it thinks it was, a little later and often too high.
    const until = performance.now() + 500;
    let raf = requestAnimationFrame(function hold() {
      if (!backTo.current) return;
      if (splitRef.current || itemFromPath() === null) window.scrollTo(0, far);
      if (performance.now() < until) raf = requestAnimationFrame(hold); else backTo.current = 0;
    });
    return () => cancelAnimationFrame(raf);
  }, [posts]);
  useEffect(() => {
    const mine = () => { backTo.current = 0; };
    const input = ['wheel', 'touchmove', 'keydown'];
    input.forEach((e) => addEventListener(e, mine, { passive: true }));
    return () => input.forEach((e) => removeEventListener(e, mine));
  }, []);
  // Coming back to the feed restores where the reader was.
  useEffect(() => { if (onFeed) window.scrollTo(0, feedScroll.current); }, [onFeed]);

  // Computers and tablets: the raised tab sits under the open feed's name, whatever width the font or the reading pane gives it.
  const tabs = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const open = tabs.current.querySelector('[aria-current]');
      if (!open) return;
      tabs.current.style.setProperty('--x', `${open.offsetLeft}px`);
      tabs.current.style.setProperty('--w', `${open.offsetWidth}px`);
    };
    place();
    const sizes = new ResizeObserver(place);
    tabs.current.querySelectorAll('.fp').forEach((el) => sizes.observe(el));
    return () => sizes.disconnect();
  }, [feed, onFeed]);

  const goFeed = (query = q, to = feed) => {
    if (openId === null && to === feed) return;
    if (openId === null) history.replaceState({ ...history.state, y: window.scrollY }, '');
    backTo.current = 0;
    history.pushState({ feed: to }, '', to === 'dissected' ? '/dissected' : '/' + searchToQuery(query, to));
    setOpenId(null);
  };
  const pickFeed = (k) => {
    if (onFeed && feed === k) return window.scrollTo({ top: 0, behavior: 'smooth' });
    track('Feed opened', { feed: feedLabel(k) });
    localStorage.feed = k;
    goFeed(k === 'dissected' || k === 'saved' || f.pick ? BLANK : q, k); // first: it notes how far down this feed was
    if (feed !== k) { feedScroll.current = 0; if (onFeed) window.scrollTo(0, 0); } // the tabs follow down the list, but another feed starts at its first story
    setFeed(k);
    if (f.pick && k !== 'topstories') { setF(BLANK); setQ(BLANK); } // the picks live on Home
  };
  // A pick opened from About: Home, showing that pick.
  const openPick = (key) => {
    const picked = withPick(key);
    localStorage.feed = 'topstories';
    setFeed('topstories');
    setF(picked); setQ(picked);
    goFeed(picked, 'topstories');
  };
  // The logo always lands on Home: top of the feed, no search, whatever page or feed was open.
  const goHome = (e) => {
    e.preventDefault();
    if (openId !== null || feed !== 'topstories') goFeed(BLANK, 'topstories');
    else if (location.search) history.replaceState(history.state, '', '/');
    feedScroll.current = 0;
    setF(BLANK); setQ(BLANK);
    localStorage.feed = 'topstories';
    setFeed('topstories');
    if (onFeed) window.scrollTo(0, 0);
  };
  // Saved, Rewind and the menu's pages: picking the open one again always goes Home, wherever it was opened from.
  const toggleSaved = (e) => (onFeed && feed === 'saved' ? goHome(e) : pickFeed('saved'));
  const openPage = (path, page, pane) => {
    if (onFeed) feedScroll.current = window.scrollY;
    if (DESK) history.scrollRestoration = pane ? 'manual' : 'auto'; // closing the pane must not jump the feed back to where it was opened
    history.pushState(pane ? { inApp: true, pane } : { inApp: true }, '', path);
    if (DESK) history.scrollRestoration = 'auto'; // there is an HNPeek page behind this one
    setOpenId(page);
  };
  useEffect(() => { const t = setTimeout(() => { loadPages(); addSplash(); }, 3000); return () => clearTimeout(t); }, []); // after the feed is up
  // The holiday look: the logo's dress and the snow, by the date and unless switched off in Settings.
  const [festive, setFest] = useState(() => !!LOOK && localStorage.holiday !== 'off');
  const setFestive = (on) => { track('Festive mode', { set: on ? 'on' : 'off' }); if (on) localStorage.removeItem('holiday'); else localStorage.holiday = 'off'; setFest(on); };
  const early = useRef(true); // the first snow lets the page draw first, switching it on again doesn't
  useEffect(() => {
    const wait = early.current ? 300 : 0;
    early.current = false;
    if (!festive) return;
    let stop, off = false;
    const t = setTimeout(() => import('./snow.js').then(({ snow }) => { if (!off) stop = snow(); }, () => {}), wait);
    return () => { off = true; clearTimeout(t); stop?.(); };
  }, [festive]);
  const openThread = (id, focus) => {
    Discussion.load(); tree(id).catch(() => {}); markRead([id]);
    const path = `/item/${id}${focus ? `#c${focus}` : ''}`;
    if (!split) return openPage(path, id, DESK && openId === null && feed !== 'dissected');
    history.replaceState(history.state, '', path); // another story in the open pane: one Back still closes it
    setOpenId(id);
  };
  // An HN link in a comment: Back returns to the comment it was in, in the pane too (deep: how many links in).
  const followLink = (id, focus) => {
    if (!split) return openThread(id, focus);
    tree(id).catch(() => {}); markRead([id]);
    history.scrollRestoration = 'manual'; // the feed beside it stays where it is
    history.pushState({ inApp: true, pane: true, deep: (history.state.deep || 0) + 1 }, '', `/item/${id}${focus ? `#c${focus}` : ''}`);
    history.scrollRestoration = 'auto';
    setOpenId(id);
  };
  // Clicking or tapping anywhere on a story opens its thread; its links and buttons keep their own job.
  const openRow = (e) => {
    const link = e.target.closest('article')?.querySelector('.title-link');
    if (!link || e.target.closest('a, button') || !getSelection().isCollapsed) return;
    e.stopPropagation(); // a card's comment text opens the thread itself
    openThread(+link.pathname.split('/').pop());
  };
  const wide = typeof openId === 'number' && !split; // the discussion page uses the wider column
  const toPage = (p) => (e) => { e.preventDefault(); if (openId === p) goHome(e); else openPage('/' + p, p); };
  const closeThread = () => {
    if (history.state?.inApp) return history.go(split ? -1 - (history.state.deep || 0) : -1); // popstate syncs the state; closing the pane skips the links followed in it
    history.pushState(null, '', '/');
    setOpenId(null);
  };
  const token = useRef(0); // drops results from a feed the user already left

  // Hidden sites drop out of feeds (not of Saved); on Saved, an unsaved story drops out without a reload.
  const visible = posts.filter(({ s }) => leaving.includes(s.id) || (feed === 'saved'
    ? saved.includes(s.id) && (savedFilter === 'all' || !read.has(s.id))
    : !hidden.includes(domainOf(s.url || ''))));
  const unread = saved.filter((id) => !read.has(id)).length;
  const marks = (s) => ({ saved: saved.includes(s.id), onSave: () => toggleSave(s.id), read: read.has(s.id), dot: feed === 'saved' && !read.has(s.id), onRead: () => markRead([s.id]) });

  const at = split ? visible.findIndex(({ s }) => s.id === openId) : -1; // the story open in the pane
  const paneAt = useRef(-1); // which one it was, for holding its place when the pane closes
  if (split && at >= 0) paneAt.current = at; // -1: the pane moved on to a thread that isn't in the feed
  // The feed is narrower beside the pane, so titles wrap differently: the story being opened or closed stays where it was on screen.
  const held = useRef(null);
  if (resized) held.current = holdRow(split ? at : paneAt.current);
  useLayoutEffect(() => {
    const h = held.current;
    held.current = null;
    return h ? keepRow(h) : undefined;
  }, [split]);
  useEffect(() => { paneAt.current = -1; }, [feed]);
  const onKey = useRef();
  onKey.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') { if (openId !== null) closeThread(); return; }
    if (!onFeed || feed === 'dissected') return;
    if (e.key === '/') { e.preventDefault(); return searchRef.current?.focus(); }
  };
  useEffect(() => {
    const h = (e) => onKey.current(e);
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, []);

  const busy = useRef(false); // one page at a time, even when scroll and keys race
  const loadPage = async (all, from, t, n) => {
    if (busy.current && from > 0) return;
    busy.current = true;
    setLoading(true);
    try {
      const page = await fetchPosts(all.slice(from, from + n));
      if (t !== token.current) return;
      setPosts((p) => (from === 0 ? page : [...p, ...page]));
      setShown(from + n);
      return page;
    } catch {
      if (t === token.current) { failed('stories'); setError(true); }
    } finally {
      if (t === token.current) { busy.current = false; setLoading(false); }
    }
  };

  const [fresh, setFresh] = useState(0); // how many newer stories are waiting behind the New stories button
  const freshAt = useRef(null); // the story on screen when the button's row came in above it
  useLayoutEffect(() => (fresh && freshAt.current ? keepRow(freshAt.current) : undefined), [fresh]);
  const checkedAt = useRef(0);
  // Saved is open and another tab saved a story: it joins the top of the list. (Before the effect that loads a feed, whose reset must win.)
  useEffect(() => {
    const more = feed === 'saved' && !loading && !error ? saved.filter((id) => !ids.includes(id)) : [];
    if (!more.length) return;
    const t = token.current;
    setIds((v) => [...more, ...v]);
    setShown((n) => n + more.length);
    fetchPosts(more).then((page) => t === token.current && setPosts((p) => [...page, ...p]), () => {});
  }, [saved, loading]);
  useEffect(() => {
    const t = ++token.current;
    setFresh(0);
    checkedAt.current = Date.now();
    const swr = !isSearch(q) && feed !== 'saved' && feed !== 'dissected' ? readSwr(feed) : null;
    setIds([]); setPosts(swr || []); setShown(0); setError(false); setLoading(feed !== 'dissected' && !swr);
    if (feed === 'dissected') return;
    (feed === 'saved' ? Promise.resolve(saved) : isSearch(q) ? searchIds(q, feed) : feedIds(feed))
      .then((all) => {
        if (t !== token.current) return;
        if (!all?.length) { // shows the empty state, counted unless it was only on the way to another word
          setTimeout(() => t === token.current && track('Dead end', { what: feed === 'saved' ? 'nothing saved' : isSearch(q) ? 'no results' : 'empty feed' }), 2000);
          return setLoading(false);
        }
        setIds(all);
        busy.current = false;
        if (isSearch(q) || feed === 'saved') return loadPage(all, 0, t, FIRST);
        // Nothing on screen yet: show the first 5 as soon as they're here, then the rest. HN's API answers about six requests at a time.
        const head = swr || knew.current ? FIRST : HEAD;
        return loadPage(all, 0, t, head)
          .then(async (p) => (p && head < FIRST ? [p, await loadPage(all, head, t, FIRST - head)] : [p, []]))
          .then(([a, b]) => a && b && writeSwr(feed, [...a, ...b]));
      })
      .catch(() => { if (t === token.current) { failed('stories'); setError(true); setLoading(false); } });
  }, [feed, retry, qKey]);

  // Coming back to the window after a while: if the top of the feed changed, offer it rather than moving the list under the reader.
  const onReturn = useRef();
  onReturn.current = async () => {
    if (document.hidden || fresh || loading || !ids.length || searching || feed === 'saved' || feed === 'dissected' || Date.now() - checkedAt.current < STALE) return;
    const t = token.current;
    checkedAt.current = Date.now();
    const now = await feedIds(feed).catch(() => null);
    if (t !== token.current) return;
    if (now) { freshAt.current = holdRow(-1); setFresh(newCount(now, ids, FIRST)); } else checkedAt.current = 0; // no answer: try again next time
  };
  useEffect(() => {
    const on = () => onReturn.current();
    addEventListener('focus', on); document.addEventListener('visibilitychange', on);
    return () => { removeEventListener('focus', on); document.removeEventListener('visibilitychange', on); };
  }, []);
  // Installed apps, phones included: has a newer HNPeek gone live since this window loaded?
  // Checks on return (focus, visibility, online) and when moving between pages, at most once a minute; offers a reload on every page, never reloads by itself.
  const [update, setUpdate] = useState(false);
  const checkUpdate = useRef(() => {});
  useEffect(() => {
    if (!BUILD || !(APP || standalone()) || update) return;
    let last = Date.now(), busy = false;
    const check = async () => {
      if (document.hidden || busy || Date.now() - last < 60_000) return;
      busy = true;
      try {
        const r = await fetch('/', { cache: 'no-store' });
        const live = r.ok ? buildOf(await r.text()) : '';
        last = Date.now();
        if (!live || live === BUILD) return;
        // Right after a deploy the new files can still be missing on some servers: offer it once they're really there.
        const js = await fetch(live.split(' ').find((f) => f.endsWith('.js')), { method: 'HEAD', cache: 'no-store' });
        if (/javascript/.test(js.headers.get('content-type'))) setUpdate(true); else last = 0;
      } catch {} // offline: keep last as-is so coming back online can retry right away
      finally { busy = false; }
    };
    checkUpdate.current = check;
    addEventListener('focus', check); addEventListener('online', check); document.addEventListener('visibilitychange', check);
    return () => { checkUpdate.current = () => {}; removeEventListener('focus', check); removeEventListener('online', check); document.removeEventListener('visibilitychange', check); };
  }, [update, APP]);
  useEffect(() => { checkUpdate.current(); }, [feed, openId]);
  // The new stories fold open at the top one after another, tinted orange for a moment so they stand out from the ones already seen.
  const knew = useRef(null);
  useLayoutEffect(() => {
    if (!knew.current) return;
    if (knew.current.feed !== feed || searching) { knew.current = null; return; }
    const more = visible.slice(0, FIRST).filter(({ s }) => !knew.current.ids.includes(s.id));
    if (!more.length) return; // the old list is still up, or loading
    knew.current = null;
    if (still()) return;
    more.map(({ s }) => rowOf(s.id)).filter(inView).forEach((el, i) => {
      fold(el, false, i * 90);
      el.animate({ backgroundColor: ['color-mix(in srgb, var(--orange) 16%, transparent)', 'color-mix(in srgb, var(--orange) 16%, transparent)', 'transparent'] }, { duration: 2600, easing: 'ease-out' });
    });
  }, [posts]);
  const showFresh = () => { track('New stories shown'); knew.current = { feed, ids }; setRetry((r) => r + 1); window.scrollTo(0, 0); };

  // A failed first load reloads the feed (no ids yet, even if cached stories are showing); a failed Load more retries just that page.
  const tryAgain = () => {
    if (!ids.length || !posts.length) return setRetry((r) => r + 1);
    setError(false);
    loadPage(ids, shown, token.current, NEXT);
  };

  // Auto-load up to AUTO_MAX (30) stories when the reader is within AHEAD of the end; after that, a button lets them reach the footer.
  useEffect(() => {
    if (loading || error || !onFeed || shown >= Math.min(ids.length, AUTO_MAX)) return;
    const all = document.querySelectorAll('main:not([hidden]):not(.pane) article');
    const el = all[Math.max(0, all.length - AHEAD)];
    if (!el) return;
    const batch = Math.min(NEXT, AUTO_MAX - shown);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadPage(ids, shown, token.current, batch), { rootMargin: '99999px 0px 400px 0px' }); // also when a jump (End, Back) has gone past it
    io.observe(el);
    return () => io.disconnect();
  }, [visible.length, shown, loading, error, ids, onFeed]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (online && error) tryAgain(); }, [online]);

  // Warm the Discussion chunk on hover/focus (free, no API call), and start tree() on pointerdown or direct /item/<id> load.
  useEffect(() => { if (typeof openId === 'number') tree(openId).catch(() => {}); }, []);
  const prefetch = (id, eager) => {
    const c = navigator.connection;
    if (c?.saveData || /2g/.test(c?.effectiveType || '')) return;
    Discussion.load();
    if (eager && id != null) tree(id).catch(() => {});
  };

  const stories = posts.map((p) => p.s);
  const feedName = feed === 'topstories' ? 'Top stories' : feed === 'saved' ? 'Saved' : FEEDS.find((x) => x.key === feed)?.label;
  const found = searching && feed !== 'saved' && feed !== 'dissected' ? (q.q.trim() ? `“${q.q.trim()}”` : q.site.trim() || PICKS.find((p) => p.key === q.pick)?.label || 'Filtered stories') : '';
  useEffect(() => {
    if (!found || openId !== null) return;
    document.title = `${found}${/^(show|ask)/.test(feed) ? ` in ${feedName}` : ''} · HNPeek`;
    return () => { document.title = 'HNPeek'; };
  }, [found, feed, openId]);
  // The feed's name (phones) and Cards / Compact. Inside Search, so the Tab key reaches it after the search box, as on screen.
  const layout = (
    <div className="feeds-row">
      <h1 className="feed-name">{found || feedName}</h1>
      <div className="seg" role="group" aria-label="Layout">
        <button type="button" title="Cards" aria-pressed={!compact} onClick={() => setDensity(false)}><Icon d={CARDS} />Cards</button>
        <button type="button" title="Compact" aria-pressed={compact} onClick={() => setDensity(true)}><Icon d={ROWS} />Compact</button>
      </div>
      {NEWCOMER && !compact && feed !== 'saved' && <Hint ready={posts.length > 0 && !isSearch(f)} seen="hint" go="Try Compact" onGo={() => setDensity(true)}>Just want headlines?</Hint>}
    </div>
  );
  return (
    <>
      {/* Tier 1: brand, HNPeek's own places and the menu. Tier 2: the feeds (a bottom bar on phones) plus the layout switch. Both line up with the page column. */}
      <header className={wide ? 'bar wide' : 'bar'}>
        <div className="bar-in">
          <a className="mark" href="/" onClick={goHome}><Logo look={festive ? LOOK : undefined} /><span>HNPeek</span></a>
          <nav className="bar-nav" aria-label="Main">
            <a className="bn-feed" href="/" aria-label="Feed" aria-current={onFeed && feed !== 'saved' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); pickFeed(feed === 'saved' ? 'topstories' : feed); }}><Icon d="M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4zM8 9h8M8 13h8M8 17h5" /><span>Feed</span></a>
            <a className="tool rewind" href="/rewind" aria-label="HN Rewind" data-tip="Classics, predictions and gems" aria-current={openId === 'rewind' ? 'page' : undefined} onClick={toPage('rewind')}><RewindEyes /><span>Rewind</span></a>
          </nav>
          <div className="tools">
            <button type="button" className="tool to-saved" aria-label={saved.length ? `Saved stories, ${saved.length}` : 'Saved stories'} data-tip="Saved stories" data-n={saved.length > 99 ? '99+' : saved.length || undefined} aria-current={feed === 'saved' && onFeed ? 'page' : undefined} onClick={toggleSaved}><Icon d={BOOKMARK} /></button>
            <Menu openId={openId} toPage={toPage} themePref={themePref} setTheme={setTheme} festive={LOOK && festive} setFestive={setFestive} />
          </div>
        </div>
      </header>
      {/* right after the top bar, which they stick to: anything ever put above it moves them too */}
      {update && (
        <div className="getapp pull" role="status">
          <span className="getapp-peek"><Logo /></span>
          <button type="button" className="getapp-go" aria-label="git pull? New version live, click to reload" data-tip="New version live, click to reload" onClick={() => { track('git pull'); location.reload(); }}><small>New version</small>git pull?<span className="getapp-ic"><Icon d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5" /></span></button>
        </div>
      )}
      {undo && (
        <div className="toast" role="status">
          <Logo />
          <span>{undo.kind === 'hide' ? <>Hiding stories from <b>{undo.d}</b></> : 'Removed from saved'}</span>
          <button type="button" onClick={undoIt}>Undo</button>
        </div>
      )}
      <nav className={wide ? 'feeds wide' : 'feeds'} aria-label="Feeds">
        <div className="pills" ref={tabs} style={{ '--i': Math.max(0, onFeed ? ['dissected', ...FEEDS.map((x) => x.key)].indexOf(feed) : -1) }}>
          <span className={onFeed && (feed === 'dissected' || FEEDS.some((x) => x.key === feed)) ? 'pills-glide on' : 'pills-glide'} aria-hidden="true" />
          {/* a real link, so search engines find Dissected */}
          <a className="fp dx-pill" href="/dissected" aria-current={onFeed && feed === 'dissected' ? 'true' : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pickFeed('dissected'); }}>
            <Icon d={DX} />
            <span>Dissected</span>
            <AiBadge />
          </a>
          {FEEDS.map((f) => (
            <button key={f.key} type="button" className="fp" aria-current={onFeed && f.key === feed ? 'true' : undefined} onClick={() => pickFeed(f.key)}><Icon d={f.icon} /><span>{f.label}</span></button>
          ))}
        </div>
        {onFeed && feed !== 'dissected' && (feed === 'saved' ? layout : (
          <Search f={f} setF={setF} busy={isSearch(f) && (settling || (loading && !posts.length))} inputRef={searchRef} n={ids.length} picks={feed === 'topstories'} label={feed === 'showstories' || feed === 'askstories' ? FEEDS.find((x) => x.key === feed).label : 'Hacker News'}>{layout}</Search>
        ))}
      </nav>

      <InstallBar />
      <InstallPill off={openId !== null} />
      <Nudge on={onFeed} onOpen={(path) => openPage(path, 'rewind')} />
      <main className="panel" ref={list} aria-live="polite" hidden={!onFeed} onClickCapture={openRow}>
        {fresh > 0 && ( // its own row at the top of the list; scrolled past that, the button follows under the top bar
          <>
            <div className="fresh"><button type="button" onClick={showFresh}><Eyes mood="ahead" />Show {fresh} new {fresh === 1 ? 'story' : 'stories'}<Icon d="M12 19V5M5 12l7-7 7 7" /></button></div>
            <div className="fresh-row" />
          </>
        )}
        {feed === 'saved' && (
          <div className="saved-bar">
            <b>Saved</b>
            <div className="saved-seg" role="group" aria-label="Filter saved stories">
              <button type="button" aria-pressed={savedFilter === 'all'} onClick={() => setSavedFilter('all')}>All <span>{saved.length}</span></button>
              <button type="button" aria-pressed={savedFilter === 'unread'} onClick={() => setSavedFilter('unread')}>Unread <span>{unread}</span></button>
            </div>
            {unread > 0 && <button type="button" className="saved-mark" onClick={readAll}>Mark all read</button>}
          </div>
        )}
        {feed === 'dissected' && (
          <ErrorBoundary resetKey={feed} onReset={() => pickFeed('topstories')}>
            <Suspense fallback={<Skel kind="card" />}><Dissected onOpen={openThread} onItem={(id) => openPage(`/dissected/${id}`, `dissected:${id}`)} /></Suspense>
          </ErrorBoundary>
        )}
        {visible.map(({ s }, i) => compact
          ? <CompactPost key={s.id} s={s} m={marks(s)} sel={i === at} onOpen={() => openThread(s.id)} onHide={feed === 'saved' ? undefined : hide} onPrefetch={prefetch} />
          : <Post key={s.id} s={s} m={marks(s)} sel={i === at} onOpen={() => openThread(s.id)} onHide={feed === 'saved' ? undefined : hide} onPrefetch={prefetch} />)}
        {/* new placeholders for every batch: the old ones pushed down by the stories would count as a layout shift */}
        {(loading || (isSearch(f) && settling)) && Array.from({ length: 3 }, (_, i) => <Skel key={`${posts.length}-${i}`} kind={compact ? 'row' : 'card'} />)}
        {error && (online
          ? <State title="Couldn’t reach Hacker News"><span>The HN API didn’t answer. Your connection may be down, or HN is having a moment.</span><button type="button" className="btn" onClick={tryAgain}>Try again</button></State>
          : <State title="You’re offline"><span>{posts.length ? 'Stories you already loaded stay here. ' : ''}HNPeek tries again when you’re back online.</span></State>)}
        {feed === 'saved' && !loading && !error && saved.length > 0 && savedFilter === 'unread' && visible.length === 0 && (
          <State title="All caught up"><span>No unread saved stories left.</span><button type="button" className="btn" onClick={() => setSavedFilter('all')}>Show all {saved.length}</button></State>
        )}
        {feed !== 'dissected' && !loading && !settling && !error && (feed === 'saved' ? !saved.length : !ids.length && !posts.length) && (feed === 'saved'
          ? <State title="Nothing saved yet"><span>Tap the bookmark on any story to keep it here for later. Saved stories stay in this browser and don’t sync between devices.</span></State>
          : searching
          ? <State title={<><Face mood="sad" />Nothing to peek at</>}><span>Try fewer words or looser filters.</span><button type="button" className="btn" onClick={() => setF(BLANK)}>Clear search</button></State>
          : <State title="Nothing here right now"><span>Hacker News sent an empty list. Try another feed.</span></State>)}
        {feed !== 'dissected' && !loading && !settling && !error && shown >= AUTO_MAX && shown < ids.length && (
          <div className="more"><button type="button" className="btn" onClick={() => { track('Load more', { feed: feedLabel(feed) }); loadPage(ids, shown, token.current, NEXT); }}>Load more stories</button></div>
        )}
        {feed === 'saved' && saved.length > 0 && (
          <div className="saved-foot">
            <Icon d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z" />
            <span>Kept in this browser only · doesn’t sync between devices.</span>
          </div>
        )}
      </main>

      {openId === 'about' && <main className="panel"><ErrorBoundary resetKey={openId} onReset={closeThread}><Suspense fallback={<Skel kind="op" />}><About onOpen={openThread} onPage={openPage} onPick={openPick} /></Suspense></ErrorBoundary></main>}
      {openId === 'install' && <main className="panel"><ErrorBoundary resetKey={openId} onReset={closeThread}><Suspense fallback={<Skel kind="op" />}><GetApp /></Suspense></ErrorBoundary></main>}
      {openId === 'rewind' && <main className="panel"><ErrorBoundary resetKey={openId} onReset={closeThread}><Suspense fallback={<Skel kind="op" />}><Rewind key={launches} onBack={closeThread} onOpen={openThread} read={read} /></Suspense></ErrorBoundary></main>}
      {openId === 'settings' && (
        <main className="panel">
          <ErrorBoundary resetKey={openId} onReset={closeThread}>
            <Suspense fallback={<Skel kind="op" />}>
              <Settings start={start} setStart={setStart} compact={compact} setDensity={setDensity} themePref={themePref} setTheme={setTheme} festive={LOOK && festive} setFestive={setFestive} hidden={hidden} setHidden={setHidden} counts={{ saved: saved.length, read: read.size }} />
            </Suspense>
          </ErrorBoundary>
        </main>
      )}

      {typeof openId === 'string' && openId.startsWith('dissected:') && (
        <main className="panel">
          <ErrorBoundary resetKey={openId} onReset={() => pickFeed('dissected')}>
            <Suspense fallback={<Skel kind="card" />}>
              <DissectedItem id={Number(openId.slice(10))} onOpen={openThread} onBack={() => (history.state?.inApp ? closeThread() : pickFeed('dissected'))} />
            </Suspense>
          </ErrorBoundary>
        </main>
      )}

      {openId === 'share' && (
        <main className="panel"><ErrorBoundary resetKey={openId} onReset={closeThread}><Suspense fallback={<Skel kind="op" />}>
          <Shared key={launches} onBack={closeThread} onFound={(id, focus) => { history.replaceState(history.state, '', `/item/${id}${focus ? `#c${focus}` : ''}`); markRead([id]); setOpenId(id); }} />
        </Suspense></ErrorBoundary></main>
      )}

      {openId === '404' && (
        <main className="panel">
          <ErrorBoundary resetKey={openId} onReset={() => goFeed(BLANK)}>
            <Suspense fallback={<Skel kind="op" />}>
              <NotFound onHome={() => goFeed(BLANK)} onRewind={toPage('rewind')} />
            </Suspense>
          </ErrorBoundary>
        </main>
      )}

      {typeof openId === 'number' && (
        <main className={split ? 'panel pane' : 'panel wide'} role={split ? 'complementary' : undefined} aria-label={split ? 'Reading pane' : undefined}>
          <ErrorBoundary resetKey={openId} onReset={closeThread}>
            <Suspense fallback={<Skel kind="op" />}>
              <Discussion key={openId} id={openId} pane={split} known={stories.find((s) => s.id === openId)} saved={saved.includes(openId)} onSave={() => toggleSave(openId)} onBack={closeThread}
                onBrief={() => openPage(`/dissected/${openId}`, `dissected:${openId}`)} onOpen={openThread} onLink={followLink} read={read} hidden={hidden} />
            </Suspense>
          </ErrorBoundary>
        </main>
      )}

      {showTop && !split && (
        <button type="button" className={wide ? 'to-top wide' : 'to-top'} aria-label="Back to top" data-tip="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <Icon d="M12 19V5M5 12l7-7 7 7" />
        </button>
      )}

      {!(onFeed && feed !== 'dissected' && loading && posts.length < FIRST) && (
        <footer className={wide ? 'foot wide' : 'foot'}>
          {/* An HN post about HNPeek itself, then the two things worth asking for at the end of a page and the code. The upvote counts nothing. */}
          <div className="foot-card">
            <div className="foot-post">
              <span className="foot-face" aria-hidden="true">{upvoted ? <Face mood="up" /> : <Logo />}</span>
              <p className="foot-title">A readable comment section<small><span>{upvoted ? '1 point · [self-promo]. ' : 'Not rewritten in Rust (yet). '}</span>Not affiliated with YC.</small></p>
              <button type="button" className="foot-up" aria-label="Upvote HNPeek" aria-pressed={upvoted} onClick={() => { if (!upvoted) track('HNPeek upvoted'); setUpvoted((v) => !v); }}><Vote up />{upvoted ? 'Upvoted' : 'Upvote'}</button>
            </div>
            <div className="foot-links">
              <a href={`https://x.com/intent/tweet?text=${encodeURIComponent('A Hacker News reader that puts the comments first (not rewritten in Rust yet). HNPeek by @iamarpandey — https://hnpeek.com')}`} target="_blank" rel="noopener"><Icon d={SHARE} /><span>Share on X</span></a>
              <a href="https://github.com/sponsors/amarlearning" target="_blank" rel="noopener"><Icon d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /><span>Sponsor<small>Free, with no ads</small></span></a>
              <a href={REPO} target="_blank" rel="noopener"><GitHub /><span>GitHub<small>Read the code</small></span></a>
            </div>
          </div>
        </footer>
      )}
    </>
  );
}
