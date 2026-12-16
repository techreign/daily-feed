# Daily Feed — design

Date: 2026-12-16 · Status: draft for approval · Name is a placeholder

## Intent and why

People who play daily puzzle games (Loldle, Framed, Globle, Episode, GuessTheGame…) bounce between 5–10 tabs every morning. Daily Feed puts them in one place: a TikTok-style vertical feed where you swipe through dailies and play them in place, a personal page of the ones you like, a tracker of your wins/losses, and a public discussion thread per game per day. It is for the general public: track for yourself, share with others.

## Goals

- **Feed:** full-screen vertical cards, swipe/scroll to the next daily. Each card shows the real game live (iframe), plus ❤️ like, "Discuss (n)" and "Open in new tab".
- **My Dailies:** your liked games plus any added from a catalog of prebuilt dailies (tagged: League, movies, geography, words, music…). Reorderable. Shows "played today" checks. Your feed can be "My Dailies only" or "Discover" (everything).
- **Tracker:** grid of games × days, each cell win ✓ / loss ✗ / not played. Per-game row shows current streak and win %. Clicking a cell shows that day's details (tries e.g. 4/6, the emoji grid, time if the game reports one, link to the thread). Clicking a game shows its history: tries distribution, best streak, average.
- **Logging results:** when you swipe past a game, the card asks you to paste your share text. A per-game parser turns it into {won, tries, maxTries, grid}. Games without a parser: manual Won/Lost + tries.
- **Daily threads:** one per game per day. Posting your result makes a result card plus an optional comment. Posts are spoiler-blurred until you've logged your own result for that day. Replies and likes on comments.
- **Sharing:** the tracker is private by default. You can share a public profile link or an image of your tracker/day.
- **Accounts are optional (user decision).** Everything works without signing in: likes, My Dailies and the tracker are saved in the browser, and you pick a display name to post in threads. Signing in (Google or email magic link) is offered for people who want to keep their progress and performance safe and across devices; on sign-in, the local data is merged into the account. Prompt gently (e.g. after a few days of tracked results), never as a gate.

## Non-goals (v1)

- Games that refuse to be embedded (X-Frame-Options / CSP frame-ancestors, e.g. NYT Wordle, or JS frame-busting). **They are excluded from the catalog entirely**, with no new-tab fallback (user decision).
- Our own original dailies (possible later, as a hedge if sites start blocking).
- Native mobile apps. The web app must work well on phones, though.
- Reading results automatically from inside the games (cross-origin, not possible).
- Friend graphs, DMs, notifications.

## Anti-goals

- Hiding or covering the games' own ads or branding, or presenting their games as ours. Each card credits the game and links to its site.
- A feed that feels like a link list. If playing in the card doesn't work smoothly, that game doesn't belong in the catalog.
- Spoilers in threads before you've played.

## Constraints

- **Embeddability decides the catalog.** Every catalog entry must pass an embed check: no X-Frame-Options, no frame-ancestors blocking, and it actually loads and plays inside an iframe (some sites break or redirect when framed). Spot check on 2026-12-16 (headers only): Loldle, Framed, Episode, GuessTheGame, Globle, Worldle (teuteuf), Costcodle, Connections Unlimited, Lessgames and Heardle sent no blocking headers; NYT Wordle sends `X-Frame-Options: DENY`. Build a script that re-checks the catalog and flags games that started blocking, and hide flagged games automatically.
- **Saves inside embeds.** Browsers partition storage for framed third-party sites, so a game's streak/progress inside our feed is separate from the same game in its own tab. Accept this; mention it once in onboarding.
- Public user content means moderation from day one: report, hide-on-N-reports, admin delete, per-user rate limits, basic profanity filter. Since posting needs no account, guest posters get an anonymous browser ID so rate limits and bans can apply to it.
- Results are self-reported. Show them as such; no global leaderboards in v1 (too easy to fake).

## Approaches considered

- **A. Embed in the feed (chosen).** Cards show the real game in an iframe. Closest to the swipe-and-play idea. Trade-off: storage partitioning and dependence on sites continuing to allow framing. Blocking games are left out.
- **B. Launcher only.** Every card opens a new tab; we own feed, tracker and threads. Robust and inoffensive to site owners, but leaving and returning for every game loses the feed feel.
- **C. Only our own dailies.** Full control and automatic tracking, but none of the games people actually play. Kept as a later addition to A.

User picked A, without the new-tab fallback for blocking games.

## Decided how (Claude's calls, stated to the user)

- Web app hosted on Fly (like the user's other sites), with a small server and a database for accounts, likes, results and threads.
- Optional sign-in: Google plus email magic link.
- Guests can post in threads under a chosen display name (Claude's call; the user only said sign-in isn't needed for v1).

## Left to the builder

- Stack details (framework, DB engine, ORM), within "web app + small server + DB on Fly".
- Feed mechanics: preloading the next card's iframe, unloading far cards, how swipe coexists with games that need their own scrolling/keyboard input (e.g. a swipe handle on the card edge rather than capturing swipes over the game).
- Share-text parsers: start with the launch catalog; each parser has fixtures from real share texts.
- "Day" definition: each game's puzzle number from its share text when present; otherwise the user's local date.
- Catalog size for launch (aim ~20–40 verified embeddable games) and tags.
- Visual design: dark, minimal, the game is the hero of each card.
- The final product name.
