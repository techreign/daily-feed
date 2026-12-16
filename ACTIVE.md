# ACTIVE — Daily Feed
Last updated: 2026-12-16

**Goal:** TikTok-style feed of daily puzzle games with My Dailies, a win/loss/tries tracker and per-day discussion threads, for the general public.

**Status:** v1 launched. Web on GitHub Pages (techreign.github.io/daily-feed), threads API on Fly (daily-feed.fly.dev), desktop = installable PWA. 13 games verified to play in-frame.

**Decisions:**
- Games that refuse framing are excluded (no new-tab fallback) — Loldle family, Teuteuf family (Worldle/Flagle/Travle), TimeGuessr, Nerdle. User: "decide the rest later" (options: ask makers for permission / featured listing, or a new-tab card).
- No sign-in in v1; everything local + guest posting. Optional sign-in (Google + email link) later, needs keys.
- Threads keyed by game + local date.

**Next:**
- Decide on frame-refusing games (permission outreach?).
- Collect real share texts per game to harden the reader (most formats unverified).
- Optional sign-in + sync; monetization ideas: featured slots for new dailies, premium stats.
