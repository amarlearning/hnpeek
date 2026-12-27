// Which features get used, counted by Umami (index.html) next to its page views. Each event already carries the page it
// happened on. Never pass what someone typed, a site they hid, or a name: only which feature, and which part of it.
// Umami loads late and may be blocked, so an early event tries once more and is then dropped.
// Offline, it waits for the connection.
export const track = (name, data, again = true) => {
  if (navigator.onLine === false) return addEventListener('online', () => setTimeout(() => track(name, data), 1000), { once: true });
  if (window.umami?.track) window.umami.track(name, data);
  else if (again) setTimeout(() => track(name, data, false), 3000);
};

// Something didn't load (stories, comments, teardown), and why.
export const failed = (what, why = 'no answer') => track('Load failed', { what, why: navigator.onLine === false ? 'offline' : why });

// How far down a thread someone gets, in top-level comments, counted each time they pause for a second. Someone who starts
// halfway (a link to a comment, a reload) is counted from there. count: the cards passed; all: the last one is on screen.
const STEPS = [5, 15, 30, 60];
export const passed = (from, seen, was) => STEPS.filter((n) => n > was && seen - from >= n);
export const watchReading = (root) => {
  let from = -1, best = 0, ended = false, timer;
  const cards = () => [...root.querySelectorAll('.thread')];
  const seen = (all) => all.filter((c) => c.getBoundingClientRect().top < innerHeight - 100).length;
  const start = () => { if (from < 0) { const all = cards(); from = all[0]?.getBoundingClientRect().top > 0 ? 0 : seen(all); } };
  const look = () => {
    const all = cards();
    if (from < 0 || !all.length) return;
    const now = seen(all);
    passed(from, now, best).forEach((n) => track('Comments read', { count: String(n) }));
    best = Math.max(best, now - from);
    if (ended || now < all.length || all.at(-1).getBoundingClientRect().bottom > innerHeight + 100) return;
    ended = true;
    track('Comments read', { count: 'all' });
  };
  const moved = () => { clearTimeout(timer); timer = setTimeout(look, 1000); };
  const input = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
  input.forEach((e) => addEventListener(e, start, { passive: true, capture: true }));
  document.addEventListener('scroll', moved, { passive: true, capture: true }); // capture: the reading pane scrolls by itself
  return () => {
    clearTimeout(timer);
    input.forEach((e) => removeEventListener(e, start, { capture: true }));
    document.removeEventListener('scroll', moved, { capture: true });
  };
};

// Links that leave HNPeek, by kind. The address itself is never sent.
// The public code: the footer and the folded corner on About link to it.
export const REPO = 'https://github.com/amarlearning/hnpeek';
export const leaving = (href, inComment, onStory) => {
  const { protocol, hostname, pathname } = new URL(href);
  if (!/^https?:$/.test(protocol)) return;
  if (/^(x|twitter)\.com$/.test(hostname) && pathname.startsWith('/intent/')) return 'Shared on X';
  if (inComment) return 'Comment link opened';
  if (hostname === 'news.ycombinator.com') return 'Opened on HN';
  if (!onStory && href.startsWith(REPO)) return 'Code opened';
  return onStory ? 'Article opened' : 'Other link opened';
};
export const watchLinks = () => {
  const on = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.button > 1 || e.defaultPrevented || a.origin === location.origin) return;
    const name = leaving(a.href, a.closest('.text, .body-text'), a.closest('article, .op, .dm, .cl'));
    if (name) track(name);
  };
  addEventListener('click', on);
  addEventListener('auxclick', on); // the middle button
  return () => { removeEventListener('click', on); removeEventListener('auxclick', on); };
};
