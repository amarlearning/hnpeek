# HNgram

Hacker News, laid out like Instagram. Posts become cards, points become likes, and the best comments sit right under each post.

## Try the prototype

Open `prototype/hngram.html` in a browser. It loads the live front page from the official HN API, so it needs internet access.

- Feed tabs: Home, Best, New, Show HN, Ask HN
- "View all N comments" opens the thread, with Top, Most discussed and Newest sorts
- The Stories bar holds Dissected: AI teardowns of big threads (sample data for now)

## Data sources

- [HN Firebase API](https://github.com/HackerNews/API): story lists, items, ranked `kids`
- [Algolia HN Search API](https://hn.algolia.com/api): full comment trees in one call

See `CLAUDE.md` for the design decisions and roadmap.
