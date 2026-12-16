import { gameById } from '../shared/catalog.ts';
import { localDate, type LocalState, type Storage, type StoredResult } from './store.ts';

// Made-up history for the "?demo" preview. Seeded, so it looks the same on every visit.
const GAMES: { id: string; skill: number }[] = [
  { id: 'framed', skill: 0.8 },
  { id: 'episode', skill: 0.65 },
  { id: 'globle', skill: 0.95 },
  { id: 'connections-unlimited', skill: 0.7 },
  { id: 'costcodle', skill: 0.85 },
  { id: 'actorle', skill: 0.6 },
];
const DAYS = 35;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grid(won: boolean, tries: number, max: number): string {
  if (!won) return '🟥'.repeat(max);
  return '🟥'.repeat(tries - 1) + '🟩' + '⬛'.repeat(Math.max(0, max - tries));
}

export function demoState(today: Date): LocalState {
  const rand = rng(20261216);
  const results: StoredResult[] = [];
  for (let back = DAYS - 1; back >= 0; back--) {
    const d = new Date(today);
    d.setDate(today.getDate() - back);
    const day = localDate(d);
    for (const [gi, g] of GAMES.entries()) {
      const game = gameById(g.id)!;
      const onRun = gi === 2 && back < 8;
      if (!onRun && rand() < 0.15 && back > 0) continue; // a skipped day now and then
      // The best game is on a clean run for the last week, so a streak shows.
      const won = onRun || rand() < g.skill;
      const max = game.maxTries ?? 6;
      const tries = won ? 1 + Math.floor(Math.pow(rand(), 1.4) * max) : max;
      results.push({ gameId: g.id, day, puzzle: String(900 + DAYS - back), won, tries, maxTries: max, grid: grid(won, tries, max) });
    }
  }
  const ids = GAMES.map((g) => g.id);
  return { liked: ids.slice(0, 3), dailies: ids, results, displayName: 'demo', guestId: 'demo-preview-guest-0000' };
}

/** Storage kept in memory only: the demo never touches the visitor's saved data. */
export function memoryStorage(initial: LocalState): Storage {
  const m = new Map<string, string>([['daily-feed:v1', JSON.stringify(initial)]]);
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

export const isDemo = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
