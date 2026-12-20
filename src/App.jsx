import { useEffect, useRef, useState } from 'react';
import { FEEDS, FB, getJSON, fetchPosts, candidates, cleanTitle, color, domainOf } from './hn.js';
import { DISSECTED } from './dissected.js';
import { Icon } from './components/ui.jsx';
import Post from './components/Post.jsx';
import PostDialog from './components/PostDialog.jsx';
import StoryViewer from './components/StoryViewer.jsx';

const PAGE = 12;
const ApiError = () => <div className="err"><b>Couldn’t reach the Hacker News API.</b><br />Check your connection and reload.</div>;

const Side = ({ stories, onOpen }) => {
  const cand = candidates(stories);
  const counts = stories.reduce((m, s) => { const d = domainOf(s.url); return d ? m.set(d, (m.get(d) || 0) + 1) : m; }, new Map());
  const doms = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <aside className="side">
      <section>
        <h2>Next up for Dissected</h2>
        <p style={{ marginBottom: 10 }}>Picked by code, not AI: lots of comments relative to points means people are arguing.</p>
        <ol>
          {cand.length
            ? cand.map(({ s, heat }) => <li key={s.id}><button type="button" onClick={() => onOpen(s.id)}>{cleanTitle(s.title)}</button><span>{heat.toFixed(1)} c/pt</span></li>)
            : <li><span>Load more stories to find candidates</span></li>}
        </ol>
      </section>
      <section>
        <h2>Domains in this feed</h2>
        <ol>
          {doms.length
            ? doms.map(([d, n]) => <li key={d}><span style={{ color: 'var(--ink)' }}>{d}</span><span>{n}</span></li>)
            : <li><span>None yet</span></li>}
        </ol>
      </section>
      <section><p>Points stand in for likes. Comment order is HN's own ranking. Nothing here is generated except Dissected.</p></section>
    </aside>
  );
};

export default function App() {
  const [feed, setFeed] = useState('topstories');
  const [ids, setIds] = useState([]);
  const [shown, setShown] = useState(0); // ids consumed so far
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [storyAt, setStoryAt] = useState(null);
  const token = useRef(0); // drops results from a feed the user already left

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
    setIds([]); setPosts([]); setShown(0); setError(false); setLoading(true);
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
      <div className="app">
        <nav className="rail" aria-label="Feeds">
          <div className="logo"><i aria-hidden="true" />HNgram</div>
          {FEEDS.map((f) => (
            <button key={f.key} type="button" className="nav" aria-current={f.key === feed} onClick={() => setFeed(f.key)}><Icon d={f.icon} />{f.label}</button>
          ))}
          <small>Live from the official HN API. Comments from Algolia HN Search.</small>
        </nav>

        <main>
          <p className="stories-label">Dissected: AI teardowns of the biggest threads (sample, generated earlier)</p>
          <div className="stories">
            {DISSECTED.map((d, n) => (
              <button key={d.id} type="button" className="story" aria-label={`Dissected: ${d.title}`} onClick={() => setStoryAt(n)}>
                <span className="ring"><span style={{ background: color(d.label) }}>{d.label}</span></span><em>{d.label}</em>
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {posts.map(({ s, top }) => <Post key={s.id} s={s} top={top} onOpen={() => setOpenId(s.id)} />)}
            {loading && Array.from({ length: PAGE }, (_, i) => <div key={i} className="skel" aria-hidden="true" />)}
            {error && <ApiError />}
          </div>
          {!loading && !error && shown < ids.length && <button type="button" className="more" onClick={() => loadPage(ids, shown, token.current)}>Load more</button>}
        </main>

        <Side stories={stories} onOpen={setOpenId} />
      </div>

      {openId !== null && <PostDialog key={openId} id={openId} known={stories.find((s) => s.id === openId)} onClose={() => setOpenId(null)} />}
      {storyAt !== null && <StoryViewer start={storyAt} onClose={() => setStoryAt(null)} />}
    </>
  );
}
