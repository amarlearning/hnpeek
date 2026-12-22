import { useEffect } from 'react';
import { Icon, BACK, Logo, AiBadge } from './ui.jsx';

// /about: what HNPeek is, what's different, and what it does with your data. Keep the privacy lines true to the code.
export default function About({ onBack }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'About · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  return (
    <section className="about">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back" onClick={onBack}><Icon d={BACK} /></button>
        <span className="disc-title">About</span>
      </div>

      <div className="about-hero">
        <Logo />
        <div className="about-hero-copy">
          <h1>Hacker News, comments first.</h1>
          <p>
            The best part of Hacker News has always been the comment section — engineers, founders, and domain experts debating what actually works. HNPeek is a fast, read-only Hacker News client built around reading those discussions comfortably, without squinting at deeply nested tables.
          </p>
        </div>
      </div>

      <div className="about-body">
        <div className="about-sec">
          <h2>What makes HNPeek different</h2>
          <div className="about-grid">
            <div className="about-card">
              <h3>Top comments up front</h3>
              <p>In Cards view, every story surfaces its top comments right under the post in HN’s own ranked order. Because Hacker News doesn’t expose comment scores, HNPeek never invents any.</p>
            </div>
            <div className="about-card">
              <h3>Readable nested threads</h3>
              <p>Every thread opens with top-level comment cards first, foldable reply branches, an Author badge for the submitter, three sorts (Top, Most discussed, Newest), and a side-by-side reading pane on wide screens.</p>
            </div>
            <div className="about-card">
              <h3>Dissected <AiBadge /></h3>
              <p>Short, structured maps of HN’s biggest discussions — the main arguments, where people disagree, the best counterpoint, claims worth checking, and open questions. It’s the only place AI is used, and every quote is checked word for word against the real comments.</p>
            </div>
            <div className="about-card">
              <h3>HN Rewind &amp; Saved queue</h3>
              <p>Browse hand-picked defining HN threads since 2007, forgotten gems, and sourced predictions in HN Rewind — or bookmark stories into a local All / Unread reading queue with Compact &amp; Cards views, Algolia search, and keyboard shortcuts (press ? on the feed).</p>
            </div>
          </div>
        </div>

        <div className="about-sec">
          <h2>Privacy &amp; how data flows</h2>
          <ul className="about-list">
            <li><b>No accounts, read-only:</b> HNPeek never asks you to sign in. To upvote or reply, every story and comment links straight back to Hacker News.</li>
            <li><b>Direct official APIs:</b> Your browser loads stories straight from the official <a href="https://github.com/HackerNews/API" target="_blank" rel="noopener">Hacker News API</a> and <a href="https://hn.algolia.com/api" target="_blank" rel="noopener">Algolia’s HN search</a>, and sends your searches to Algolia.</li>
            <li><b>Public Dissected generation:</b> Dissected teardowns come from HNPeek’s own server, which sends public HN threads (never anything about you) to Cloudflare’s AI service once per thread.</li>
            <li><b>Local preferences &amp; analytics:</b> Your settings, hidden sites, saved stories, and read markers stay in your browser only and don’t sync between devices. Visits are counted with Google Analytics, which may set cookies and see searches, and Umami, which doesn’t.</li>
          </ul>
        </div>

        <div className="about-sec">
          <h2>Quick questions</h2>
          <dl className="about-faq">
            <div>
              <dt>Is HNPeek affiliated with Y Combinator?</dt>
              <dd>No — HNPeek is an independent, unofficial client built for reading Hacker News discussions.</dd>
            </div>
            <div>
              <dt>Can I install HNPeek as an app?</dt>
              <dd>Yes — install it from your browser on desktop or mobile for a full-screen window, quick update checks, and the desktop reading pane.</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
