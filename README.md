# HNPeek

Hacker News, laid out like Instagram. Posts become cards, points become likes, and the best comments sit right under each post.

## Run it

React + Vite frontend, served by a Cloudflare Worker (free plan). Needs Node 20+ and internet access (it loads the live HN API).

```bash
npm install
npm run dev       # UI with hot reload
npm run preview   # production build + Worker on http://localhost:8787
```

Live at https://hnpeek.com (also https://hnpeek.amarpandey.workers.dev). Every push to `main` deploys it through GitHub Actions (`.github/workflows/deploy.yml`): test, build, `wrangler deploy`. The repo needs one secret, `CLOUDFLARE_API_TOKEN`.

```bash
npm run deploy    # manual fallback only (needs `npx wrangler login`)
```

- Feed tabs: Dissected, Home, New, Show HN, Ask HN
- "View all N comments" opens the thread, with Top, Most discussed and Newest sorts
- The Dissected tab (marked AI) holds teardowns of HN's top 10 best threads (written by an open model on Cloudflare Workers AI, every quote checked against the real comments)

## Data sources

- [HN Firebase API](https://github.com/HackerNews/API): story lists, items, ranked `kids`
- [Algolia HN Search API](https://hn.algolia.com/api): full comment trees in one call

See `CLAUDE.md` for the design decisions and roadmap.
