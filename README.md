![HNPeek: the good part of Hacker News is the comments](public/og.png)

# HNPeek

Didn’t read the article, went straight to the comments? Same. Readable threads, the big arguments mapped out with the help of AI, and the best of Hacker News since 2007.

Live at **https://hnpeek.com**. Unofficial, not affiliated with Hacker News or Y Combinator.

[<img src="https://i.ytimg.com/vi/gSFyEhrf6zU/maxresdefault.jpg" width="100%" alt="Watch the HNPeek video on YouTube">](https://www.youtube.com/watch?v=gSFyEhrf6zU)

**[▶ Watch the video](https://www.youtube.com/watch?v=gSFyEhrf6zU)** (1 min 18 s, with sound)

## What's inside

- **Feeds**: `Dissected`, `Home`, `New`, `Show HN`, `Ask HN`, plus `Saved` (kept in your browser, no account)
- **Cards and Compact**: Cards show the top comments under each story (where new visitors start), Compact is for fast scanning
- **Threads (`/item/<id>`)**: replies open in place and fold away, sorted by `HN order`, `Most discussed` or `Newest`. On a wide screen the thread opens beside the feed
- **Dissected**: the biggest threads as maps, one dot per comment, with the main arguments picked and named with the help of AI and shown in the commenters' own words
- **HN Rewind (`/rewind`)**: the threads that defined HN, in a chest of drawers with one drawer per year since 2007, plus **Forgotten gems**
- **Predictions (`/rewind/predictions`)**: 20 old HN predictions. Guess which came true, then see what happened
- **Search and filters**: by time, points, comments or site, with one-tap picks (Today's best, Big arguments, Quiet gems)
- **Installable**: works as an app on computers and phones, no app store. On Android, share any link to HNPeek to find its HN thread
- **Yours to set**: dark mode, hidden sites and the feed you start on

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
- [Algolia HN Search API](https://hn.algolia.com/api): search and full comment trees

## License

Copyright © 2026 Amar Prakash Pandey. All rights reserved.

This is not an open source project. You're welcome to read the code and run it on your own machine to tinker with it, but please don't host your own copy.
