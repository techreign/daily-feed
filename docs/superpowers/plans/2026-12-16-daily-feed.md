# Daily Feed Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web app where you swipe through embeddable daily puzzle games, keep a personal list and tracker, and discuss each day's puzzle.

**Architecture:** One Node process serves a built Vite/React SPA and a JSON API. SQLite (built-in `node:sqlite`) on a Fly volume holds threads, posts, reports and optional accounts. Guest data (likes, My Dailies, results) lives in localStorage and syncs to the server only when signed in.

**Tech Stack:** Node 24, TypeScript, Express 5, `node:sqlite`, Vite + React 19, Vitest + supertest, Fly.io (region yyz, volume at /data).

**Spec:** `docs/superpowers/specs/2026-12-16-daily-feed-design.md`

## Global Constraints

- Only games that pass the embed check are in the catalog; blocking games are excluded entirely, with no new-tab fallback.
- Never cover or hide a game's own ads/branding; every card credits the game and links to its site.
- Everything works without an account; sign-in is optional and never a gate.
- Thread posts are spoiler-blurred until the viewer has logged a result for that game+day.
- No global leaderboards.
- Dark, minimal UI; the game is the hero of each card. Must work well on phones.
- Dev port 5201.

## Review Focus

- Pasting share text for the wrong game, or junk text → clear "doesn't look like a Framed result" message, offer manual entry; never logs garbage.
- Logging the same game+day twice → replaces the earlier result, tracker shows one cell.
- Swiping on a card whose game uses arrow keys/touch → feed must not steal input; swiping only via the side handle/buttons/wheel outside the frame.
- A game that starts blocking framing after launch → embed check marks it `blocked`, feed hides it.
- Guest spamming a thread → rate limit (5 posts / 10 min per guest id) returns 429 with a readable message.

---

### Task 1: Scaffold + catalog + embed check

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/shared/catalog.ts`, `scripts/embed-check.ts`, `tests/catalog.test.ts`.

**Interfaces:**
- Produces: `type Game = { id: string; name: string; url: string; tags: string[]; maxTries: number | null; blurb: string; status: 'ok' | 'blocked' }`, `CATALOG: Game[]`, `playableGames(): Game[]` (status ok).

- [ ] Test: every catalog entry has unique id, https url, ≥1 tag; `playableGames()` excludes `blocked`.
- [ ] Implement catalog from header-checked sites (Loldle, Framed, Episode, GuessTheGame, Globle, Worldle, Costcodle, Connections Unlimited, Lessgames, plus further candidates that pass).
- [ ] `scripts/embed-check.ts`: fetch each url, flag X-Frame-Options or CSP frame-ancestors not allowing us; print table; `--write` updates statuses in a JSON sidecar `src/shared/embed-status.json` read by catalog.
- [ ] Manually load each in an iframe in Chrome; drop any that frame-bust or break.
- [ ] Commit.

### Task 2: Share-text parsers

**Files:** Create `src/shared/parse.ts`, `tests/parse.test.ts`.

**Interfaces:**
- Produces: `type ParsedResult = { gameId: string; puzzle: string | null; won: boolean; tries: number | null; maxTries: number | null; grid: string | null }`, `parseShare(gameId: string, text: string): ParsedResult | { error: string }`, `detectGame(text: string): string | null`.

- [ ] Tests with real share-text fixtures per game (win, loss, other-game text → error, junk → error). Fixtures collected from each game's real share output.
- [ ] Implement per-game parsers plus a generic fallback (`N/M` or `X/M`, emoji grid with a single 🟩 row = win).
- [ ] Commit.

### Task 3: Local store

**Files:** Create `src/client/store.ts`, `tests/store.test.ts`.

**Interfaces:**
- Produces: `getState(): LocalState`, `toggleLike(id)`, `addDaily(id)`, `removeDaily(id)`, `moveDaily(id, dir: -1|1)`, `logResult(r: ParsedResult & { day: string })` (replaces same game+day), `results(): StoredResult[]`, `streak(gameId): number`, `bestStreak(gameId)`, `winRate(gameId)`, `triesHistogram(gameId)`, `guestId(): string`, `displayName` get/set. `day` = `puzzle` when present, else local `YYYY-MM-DD`.

- [ ] Tests: like/unlike; liking adds to My Dailies; logging twice replaces; streak counts consecutive days of wins ending today/yesterday; win rate; histogram.
- [ ] Implement over an injectable storage (default localStorage).
- [ ] Commit.

### Task 4: API server

**Files:** Create `server/db.ts`, `server/app.ts`, `server/index.ts`, `server/moderation.ts`, `tests/api.test.ts`.

**Interfaces:**
- Produces HTTP: `GET /api/health`; `GET /api/threads/:gameId/:day` → `{ posts, counts }`; `POST /api/threads/:gameId/:day/posts` `{ guestId, name, body, result? , parentId? }`; `POST /api/posts/:id/like`; `POST /api/posts/:id/report`; `GET /api/counts?keys=g:d,...`; serves `dist/` for everything else.
- Moderation: 5 posts / 10 min per guest id (429), body ≤ 1000 chars, basic profanity mask, auto-hide at 3 reports, `ADMIN_TOKEN` header allows `DELETE /api/posts/:id`.

- [ ] Tests with supertest on a temp DB: post/list, reply nesting, rate limit 429, report-hide at 3, admin delete, validation 400s.
- [ ] Implement.
- [ ] Commit.

### Task 5: Feed UI

**Files:** Create `src/client/main.tsx`, `App.tsx`, `Feed.tsx`, `GameCard.tsx`, `ResultPrompt.tsx`, `styles.css`.

- [ ] Full-height snap-scroll cards; iframe loads for current ±1 card only; navigation via side handle, ↑/↓ buttons, and wheel/touch on the card chrome (not over the frame).
- [ ] Card chrome: game name + link, ❤️, "Discuss (n)", "Log result" → `ResultPrompt` (paste → `parseShare`, error message, manual Won/Lost + tries fallback). Prompt also appears when you swipe past a card you interacted with.
- [ ] Toggle Discover / My Dailies feed.
- [ ] Screenshot desktop + phone viewport; commit.

### Task 6: My Dailies + catalog page

**Files:** Create `src/client/MyDailies.tsx`, `Catalog.tsx`.

- [ ] My Dailies list with played-today ✓, reorder, remove; catalog grid with tag filter and Add.
- [ ] Screenshot; commit.

### Task 7: Tracker

**Files:** Create `src/client/Tracker.tsx`, `GameHistory.tsx`, `DayDetail.tsx`, `shareImage.ts`.

- [ ] Games × last 14 days grid (✓/✗/·), streak, win %; cell → DayDetail (tries, grid, thread link); game → history (histogram, best streak, average).
- [ ] Share: download PNG of tracker via canvas.
- [ ] Screenshot; commit.

### Task 8: Threads UI

**Files:** Create `src/client/Thread.tsx`.

- [ ] Thread drawer per game+day: result cards, comments, replies, likes, report; blur posts until viewer logged a result for that game+day ("Log your result to reveal"); display-name picker on first post.
- [ ] Screenshot; commit.

### Task 9: Deploy

**Files:** Create `Dockerfile`, `fly.toml`, `README.md`, `ACTIVE.md`.

- [ ] Fly app in yyz with volume `/data`, health check `/api/health`; deploy; curl health + a thread round-trip on the live URL; screenshot live.

### Deferred (separate follow-up, needs the user's keys)

Optional sign-in (Google OAuth client, email-sending provider for magic links) and server sync of local data. v1 ships with guest mode only; the Sign-in entry point is added when credentials exist.
