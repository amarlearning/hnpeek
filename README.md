![HNPeek: the good part of Hacker News is the comments](public/og.png)

# HNPeek

Didn’t read the article, went straight to the comments? Same. Readable threads, the big arguments mapped out with the help of AI, and the best of Hacker News since 2007.

Live at **https://hnpeek.com**. Unofficial, not affiliated with Hacker News or Y Combinator.

## What's inside

- **Feeds**: `Dissected`, `Home`, `New`, `Show HN`, `Ask HN`, plus `Saved` (stored locally in your browser)
- **Cards & Compact views**: Cards with generated covers and the top 2 comments inline (where new visitors start), or Compact for fast scanning
- **Discussion pages (`/item/<id>`)**: Full comment trees with `Top`, `Most discussed`, and `Newest` sorts, collapsible branches, Author badges, and a direct `HN` link
- **HN Rewind (`/rewind`)**: Hand-picked defining HN threads since 2007, plus **Forgotten gems** and **Predictions**
- **Dissected**: the biggest threads as maps, one dot per comment, with the main arguments picked and named with the help of AI and shown in the commenters' own words
- **Search, filters & preferences**: Algolia-powered title search, period/score/comment/site filters, one-tap picks (Today's best, Big arguments, Quiet gems), one-tap site hiding, dark mode, keyboard shortcuts (`j`/`k`/`o`/`c`/`s`/`/`/`?`), and installable PWA

## Run locally

React + Vite frontend, served by a Cloudflare Worker. Needs Node 22.19 or newer.

```bash
npm install
npm test
npm run dev       # the app with hot reload; no account needed
```

`npm run dev` reads the Dissected teardowns from hnpeek.com, so it's all you need to look around or change the UI.

To run the Worker and its database too, you need your own free Cloudflare account. Put your account ID in `wrangler.jsonc` as `account_id`, then:

```bash
npx wrangler login
npx wrangler d1 migrations apply hnpeek --local   # creates the local database (it starts empty)
npm run preview                                   # production build + Worker on http://localhost:8787
```

## Deploy

Every push to `main` is tested, built and deployed to hnpeek.com by [GitHub Actions](.github/workflows/deploy.yml).

## Data sources

- [HN Firebase API](https://github.com/HackerNews/API): story lists, items, ranked `kids`
- [Algolia HN Search API](https://hn.algolia.com/api): front page, search, and full comment trees

## License

Copyright © 2026 Amar Prakash Pandey. All rights reserved.

This is not an open source project. You're welcome to read the code and run it on your own machine to tinker with it, but please don't host your own copy.
