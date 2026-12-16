# Daily Feed

Swipe through daily puzzle games (Framed, Globle, Connections Unlimited and more), keep your own list, track wins and tries, and talk about today's puzzle.

- **Web:** https://techreign.github.io/daily-feed/ (GitHub Pages)
- **Desktop:** open the site in Chrome or Edge and click **Install app** (or the install icon in the address bar)
- **Threads API:** https://daily-feed.fly.dev (Fly, sleeps when idle)

## Develop

```
npm install
npm run dev        # web on :5201, API on :5202
npm test
npm run typecheck
npm run embed-check   # re-check which games still allow being shown in the feed
```

The library has 801 dailies; 555 play inside the feed and the rest open in a new tab. How it was built and how to add games: docs/library.md. Suggestions from users: `npm run submissions`. Preview the tracker with made-up data: add `?demo` to the URL.

## Deploy

- Web: push to `main`; `.github/workflows/pages.yml` builds and publishes to Pages.
- API: `flyctl deploy` (app `daily-feed`, volume `daily_feed_data` at /data). Secrets: `ADMIN_TOKEN`, `IP_SALT`.
- Hide a post: `curl -X DELETE https://daily-feed.fly.dev/api/posts/<id> -H "x-admin-token: $(cat .admin-token)"`
