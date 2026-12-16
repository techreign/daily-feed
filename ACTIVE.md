# ACTIVE — Daily Feed
Last updated: 2026-12-16

**Goal:** TikTok-style feed of daily puzzle games with My Dailies, a win/loss/tries tracker and per-day discussion threads, for the general public.

**Status:** live. Web on GitHub Pages (techreign.github.io/daily-feed), threads + suggestions API on Fly (daily-feed.fly.dev), desktop = installable PWA.
- Library: 801 dailies, 555 play in the feed (13 hand-picked + scanned list, see docs/library.md). The rest open in a new tab.
- Redesign (per-game accent colours, icon rail, card pages), catalog search, Suggest a daily page, `?demo` preview with made-up tracker data.

**Decisions:**
- Games that refuse framing stay in the library as "opens in a new tab" (Loldle family, Teuteuf family, etc.). Permission outreach still undecided.
- Library sourced from aukspot/dles (GPL repo): only names/links/categories used, our own blurbs.
- No sign-in yet; everything local + guest posting. Optional sign-in later, needs keys.
- Threads keyed by game + local date. Discover = hand-picked first, rest shuffled per day.

**Next:**
- Review suggestions: `npm run submissions`.
- Re-scan the library now and then (sites change); dropped "moved" sites (e.g. Octordle → Merriam-Webster) could come back.
- Collect real share texts to harden the result reader (library games use the generic reader).
- Optional sign-in + sync; monetization: featured slots for new dailies, premium stats.
