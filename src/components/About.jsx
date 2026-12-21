import { useEffect } from 'react';
import { Icon, BACK } from './ui.jsx';

// /about: what HNPeek is and what it does with your data. Keep the privacy lines true to the code.
export default function About({ onBack }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'About · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  return (
    <section className="about">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back to the feed" onClick={onBack}><Icon d={BACK} /></button>
        <h1>About</h1>
      </div>
      <div className="about-body">
        <h2>Hacker News, comments first</h2>
        <p>HNPeek shows Hacker News stories the way Instagram shows posts. The point is the discussion: each story carries its top comments, and every thread opens as a page you can actually read.</p>
        <h3>What's different</h3>
        <ul>
          <li>Top comments under each story, in HN's own order. HN publishes no comment scores, so none are invented.</li>
          <li>Threads with nested replies you can fold, a Next comment jump, and three sorts: Top, Most discussed, Newest.</li>
          <li>Dissected: a map of HN's biggest discussions (the main arguments, where people disagree, the best counterpoint, claims worth checking, open questions) to help you read the thread, not replace it. It is the only place AI is used: each one is written once, every quote is checked word for word, and every point links back to the comments it quotes.</li>
          <li>Cards or a compact list, dark mode, and keyboard shortcuts (press ? on the feed).</li>
        </ul>
        <h3>Privacy</h3>
        <ul>
          <li>No accounts and no sign-in. HNPeek is read-only: to vote or reply, follow the links to HN.</li>
          <li>Your browser loads stories straight from the official <a href="https://github.com/HackerNews/API" target="_blank" rel="noopener">Hacker News API</a> and <a href="https://hn.algolia.com/api" target="_blank" rel="noopener">Algolia's HN search</a>, and sends your searches only to Algolia. Dissected teardowns come from HNPeek's own server, which sends public HN threads (never anything about you) to Cloudflare's AI service to write them.</li>
          <li>Your settings, hidden sites, saved stories and what you've read are kept in your browser only, so they don't sync between devices. HNPeek uses Google Tag Manager to count visits, which loads Google's scripts and may set cookies.</li>
        </ul>
        <p className="fine">Unofficial. Not affiliated with Hacker News or Y Combinator.</p>
      </div>
    </section>
  );
}
