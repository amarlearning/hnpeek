![HNPeek](public/og.png)

# HNPeek

Hacker News with the comments up front — top comments under every post, readable nested threads, HN Rewind, and AI-mapped teardowns of the biggest discussions.

Live at **https://hnpeek.com** (also https://hnpeek.amarpandey.workers.dev).

## What's inside

- **Feeds**: `Dissected`, `Home`, `New`, `Show HN`, `Ask HN`, plus `Saved` (stored locally in your browser)
- **Cards & Compact views**: Compact by default for fast scanning, or Cards with generated covers and top 2 comments inline
- **Discussion pages (`/item/<id>`)**: Full comment trees with `Top`, `Most discussed`, and `Newest` sorts, collapsible branches, Author badges, and a direct `HN` link
- **HN Rewind (`/rewind`)**: Hand-picked defining HN threads since 2007, plus **Forgotten gems** and **Predictions**
- **Dissected**: AI teardowns of HN's top 10 best threads (generated once via Cloudflare Workers AI, stored in D1, every quote verified against real comments)
- **Search, filters & preferences**: Algolia-powered title search, period/score/comment/site filters, one-tap site hiding, dark mode, keyboard shortcuts (`j`/`k`/`o`/`c`/`s`/`/`/`?`), and installable PWA

## Run locally

React + Vite frontend, served by a Cloudflare Worker (free plan). Needs Node 20+ and internet access.

```bash
npm install
npm test          # Node built-in test runner
npm run dev       # UI with hot reload
npm run preview   # production build + Worker on http://localhost:8787
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: a `check` job (`npm ci`, `npm test`, `npm run build`) followed by `deploy` (`npx wrangler deploy` with `CLOUDFLARE_API_TOKEN`).

```bash
npm run deploy    # manual fallback only (needs `npx wrangler login`)
```

## Data sources

- [HN Firebase API](https://github.com/HackerNews/API): story lists, items, ranked `kids`
- [Algolia HN Search API](https://hn.algolia.com/api): front page, search, and full comment trees
