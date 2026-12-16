# The daily library

`src/shared/library.json` is the wider list of daily games, on top of the hand-picked ones in `src/shared/catalog.ts`.

## Where it came from (2026-12-16)

- **Candidates:** the 816 dailies in the community-run [aukspot/dles](https://github.com/aukspot/dles) list (dles.aukspot.com). We took only names, links and categories. Every description in `library.json` is our own.
- **Reachability:** each link was fetched. Dead links, error pages and sites that now redirect to another domain were dropped.
- **Header check:** sites that send `X-Frame-Options` or a CSP `frame-ancestors` rule can't be shown inside our page. They are kept with `status: "blocked"` and open in a new tab.
- **In-frame check:** every site that passed the header check was loaded inside the same sandboxed iframe the app uses, in real Chrome (Playwright). A site was marked `blocked` when it:
  - escaped the frame,
  - showed a "not the official site" style message,
  - showed a bot challenge,
  - or stayed blank after a long wait and a look at its screenshot.

  Everything else is `ok` and plays in the feed.

## Adding more

User suggestions come in through the Suggest page (`POST /api/submissions`). To review them, run:

- `npm run submissions` to list what's waiting, most-suggested first.
- `npm run submissions -- --added <id>` or `-- --rejected <id>` to close one.

To add a game, give it an entry in `library.json`, then run `npm run embed-check` and test it in a frame before marking it `ok`.
