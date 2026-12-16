import embedStatus from './embed-status.json' with { type: 'json' };
import library from './library.json' with { type: 'json' };

export type Game = {
  id: string;
  name: string;
  url: string;
  tags: string[];
  maxTries: number | null;
  blurb: string;
  status: 'ok' | 'blocked';
  /** From the wider scanned library rather than the hand-picked list. */
  library?: boolean;
};

type GameDef = Omit<Game, 'status'>;

// Only games whose sites allow being shown inside another page.
// scripts/embed-check.ts re-tests them and writes embed-status.json.
const DEFS: GameDef[] = [
  { id: 'loldle', name: 'LoLdle', url: 'https://loldle.net/', tags: ['league', 'gaming'], maxTries: null, blurb: 'Guess the League of Legends champion.' },
  { id: 'dotadle', name: 'Dotadle', url: 'https://dotadle.net/', tags: ['gaming'], maxTries: null, blurb: 'Guess the Dota 2 hero.' },
  { id: 'pokedle', name: 'Pokedle', url: 'https://pokedle.net/', tags: ['gaming', 'anime'], maxTries: null, blurb: 'Guess the Pokémon.' },
  { id: 'smashdle', name: 'Smashdle', url: 'https://smashdle.net/', tags: ['gaming'], maxTries: null, blurb: 'Guess the Smash Bros fighter.' },
  { id: 'narutodle', name: 'Narutodle', url: 'https://narutodle.net/', tags: ['anime'], maxTries: null, blurb: 'Guess the Naruto character.' },
  { id: 'onepiecedle', name: 'Onepiecedle', url: 'https://onepiecedle.net/', tags: ['anime'], maxTries: null, blurb: 'Guess the One Piece character.' },
  { id: 'framed', name: 'Framed', url: 'https://framed.wtf/', tags: ['movies'], maxTries: 6, blurb: 'Name the movie from its frames.' },
  { id: 'episode', name: 'Episode', url: 'https://episode.wtf/', tags: ['tv'], maxTries: 10, blurb: 'Name the TV show from its frames.' },
  { id: 'guessthegame', name: 'GuessTheGame', url: 'https://guessthe.game/', tags: ['gaming'], maxTries: 6, blurb: 'Name the video game from screenshots.' },
  { id: 'actorle', name: 'Actorle', url: 'https://actorle.com/', tags: ['movies'], maxTries: 8, blurb: 'Guess the actor from their films.' },
  { id: 'globle', name: 'Globle', url: 'https://globle-game.com/', tags: ['geography'], maxTries: null, blurb: 'Find the mystery country by heat.' },
  { id: 'worldle', name: 'Worldle', url: 'https://worldle.teuteuf.fr/', tags: ['geography'], maxTries: 6, blurb: 'Guess the country from its shape.' },
  { id: 'flagle', name: 'Flagle', url: 'https://www.flagle.io/', tags: ['geography'], maxTries: 6, blurb: 'Reveal the flag piece by piece.' },
  { id: 'travle', name: 'Travle', url: 'https://travle.earth/', tags: ['geography'], maxTries: null, blurb: 'Connect two countries by land.' },
  { id: 'countryle', name: 'Countryle', url: 'https://countryle.com/', tags: ['geography'], maxTries: null, blurb: 'Guess the country from its stats.' },
  { id: 'timeguessr', name: 'TimeGuessr', url: 'https://timeguessr.com/', tags: ['geography', 'history'], maxTries: null, blurb: 'Place a photo in time and space.' },
  { id: 'angle', name: 'Angle', url: 'https://angle.wtf/', tags: ['math'], maxTries: 4, blurb: 'Guess the angle in four tries.' },
  { id: 'nerdle', name: 'Nerdle', url: 'https://nerdlegame.com/', tags: ['math'], maxTries: 6, blurb: 'Find the hidden equation.' },
  { id: 'costcodle', name: 'Costcodle', url: 'https://costcodle.com/', tags: ['shopping'], maxTries: 6, blurb: 'Guess the price of a Costco item.' },
  { id: 'connections-unlimited', name: 'Connections Unlimited', url: 'https://www.connectionsunlimited.org/', tags: ['words'], maxTries: 4, blurb: 'Sort 16 words into four groups.' },
  { id: 'semantle', name: 'Semantle', url: 'https://semantle.com/', tags: ['words'], maxTries: null, blurb: 'Find the word by meaning.' },
  { id: 'squaredle', name: 'Squaredle', url: 'https://squaredle.app/', tags: ['words'], maxTries: null, blurb: 'Find every word in the grid.' },
  { id: 'spotle', name: 'Spotle', url: 'https://spotle.io/', tags: ['music'], maxTries: 10, blurb: 'Guess the Spotify artist.' },
  { id: 'statle', name: 'Statle', url: 'https://statle.us/', tags: ['geography'], maxTries: null, blurb: 'Guess the US state.' },
];

const STATUS = embedStatus as Record<string, 'ok' | 'blocked'>;

// Games whose own page script refuses to run inside a frame (seen in a real
// iframe test on 2026-12-16), so a header check can't catch them. Kept in the
// catalog for a later decision (permission from the makers or a new-tab card).
export const FRAME_REFUSERS: string[] = [
  'loldle', 'dotadle', 'pokedle', 'smashdle', 'narutodle', 'onepiecedle', // "non-official website"
  'worldle', 'flagle', 'travle', // "re-hosting ... steal revenue"
  'timeguessr', 'nerdle', // ask you to leave the frame
];

/** Same site however it's written: no scheme, no www, no trailing slash. */
export function siteKey(url: string): string {
  const u = new URL(url);
  return (u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '')).toLowerCase();
}

const CURATED: Game[] = DEFS.map((d) => ({
  ...d,
  status: FRAME_REFUSERS.includes(d.id) ? 'blocked' : (STATUS[d.id] ?? 'ok'),
}));

// The wider library: found by scripts/scan (header check + a real in-frame test in Chrome), see docs/library.md.
const curatedKeys = new Set(CURATED.map((g) => siteKey(g.url)));
const curatedIds = new Set(CURATED.map((g) => g.id));
const LIBRARY: Game[] = (library as Game[])
  .filter((g) => !curatedKeys.has(siteKey(g.url)) && !curatedIds.has(g.id))
  .map((g) => ({ ...g, library: true }));

export const CATALOG: Game[] = [...CURATED, ...LIBRARY];

const LABELS: Record<string, string> = { tv: 'TV', misc: 'Other', cards: 'Cards & board' };
export const tagLabel = (t: string) => LABELS[t] ?? t[0].toUpperCase() + t.slice(1);

export const TAGS: string[] = [...new Set(CATALOG.flatMap((g) => g.tags))].sort();

export function playableGames(): Game[] {
  return CATALOG.filter((g) => g.status === 'ok');
}

/** Discover: the hand-picked games first, then the rest of the playable library in a fresh order each day. */
export function discoverOrder(day: string): Game[] {
  let seed = [...day].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const playable = playableGames();
  const rest = playable.filter((g) => g.library);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...playable.filter((g) => !g.library), ...rest];
}

export function gameById(id: string): Game | undefined {
  return CATALOG.find((g) => g.id === id);
}

/** Search the whole dataset by name, blurb or tag. Name hits rank first; games that play in the feed come before ones that open in a new tab. */
export function searchGames(query: string, tag: string | null = null): Game[] {
  const q = query.trim().toLowerCase();
  const score = (g: Game) => {
    if (!q) return 1;
    const name = g.name.toLowerCase();
    if (name.startsWith(q)) return 3;
    if (name.includes(q) || g.id.includes(q)) return 2;
    if (g.blurb.toLowerCase().includes(q) || g.tags.some((t) => t.includes(q))) return 1;
    return 0;
  };
  return CATALOG.filter((g) => !tag || g.tags.includes(tag))
    .map((g) => ({ g, s: score(g) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => Number(a.g.status === 'blocked') - Number(b.g.status === 'blocked') || b.s - a.s)
    .map((x) => x.g);
}
