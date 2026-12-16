import type { ParsedResult } from '../shared/parse.ts';

export type Storage = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export type StoredResult = ParsedResult & { day: string };
export type LocalState = {
  liked: string[];
  dailies: string[];
  results: StoredResult[];
  displayName: string;
  guestId: string;
};

const KEY = 'daily-feed:v1';

export function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function addDays(day: string, n: number): string {
  const d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return localDate(d);
}

/** One thread per game per local day: someone who hasn't played yet can't know the puzzle number. */
export function threadKey(r: { day: string }): string {
  return r.day;
}

function newId(): string {
  const c = globalThis.crypto;
  return c?.randomUUID ? c.randomUUID() : Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
}

function load(storage: Storage): LocalState {
  const empty: LocalState = { liked: [], dailies: [], results: [], displayName: '', guestId: newId() };
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return empty;
    const s = JSON.parse(raw);
    return { ...empty, ...s, guestId: typeof s.guestId === 'string' ? s.guestId : empty.guestId };
  } catch {
    return empty;
  }
}

export function createStore(storage: Storage, now: () => Date = () => new Date()) {
  let state = load(storage);
  const listeners = new Set<() => void>();
  const save = (next: LocalState) => {
    state = next;
    storage.setItem(KEY, JSON.stringify(state));
    listeners.forEach((l) => l());
  };
  save(state);

  const forGame = (gameId: string) =>
    state.results.filter((r) => r.gameId === gameId).sort((a, b) => a.day.localeCompare(b.day));

  return {
    getState: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    today: () => localDate(now()),
    toggleLike(id: string) {
      const liked = state.liked.includes(id) ? state.liked.filter((x) => x !== id) : [...state.liked, id];
      const dailies = liked.includes(id) && !state.dailies.includes(id) ? [...state.dailies, id] : state.dailies;
      save({ ...state, liked, dailies });
    },
    addDaily(id: string) {
      if (!state.dailies.includes(id)) save({ ...state, dailies: [...state.dailies, id] });
    },
    removeDaily(id: string) {
      save({ ...state, dailies: state.dailies.filter((x) => x !== id) });
    },
    moveDaily(id: string, dir: -1 | 1) {
      const d = [...state.dailies];
      const i = d.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.length) return;
      [d[i], d[j]] = [d[j], d[i]];
      save({ ...state, dailies: d });
    },
    logResult(r: StoredResult) {
      const results = state.results.filter((x) => !(x.gameId === r.gameId && x.day === r.day));
      save({ ...state, results: [...results, r] });
    },
    results: () => state.results,
    resultFor: (gameId: string, day: string) => state.results.find((r) => r.gameId === gameId && r.day === day),
    streak(gameId: string): number {
      const won = new Set(forGame(gameId).filter((r) => r.won).map((r) => r.day));
      const today = localDate(now());
      let day = won.has(today) ? today : addDays(today, -1);
      const todayResult = state.results.find((r) => r.gameId === gameId && r.day === today);
      if (todayResult && !todayResult.won) return 0;
      let n = 0;
      while (won.has(day)) {
        n++;
        day = addDays(day, -1);
      }
      return n;
    },
    bestStreak(gameId: string): number {
      let best = 0, run = 0, prev = '';
      for (const r of forGame(gameId)) {
        run = r.won ? (prev && addDays(prev, 1) === r.day && run > 0 ? run + 1 : 1) : 0;
        best = Math.max(best, run);
        prev = r.day;
      }
      return best;
    },
    winRate(gameId: string): number | null {
      const rs = forGame(gameId);
      return rs.length ? rs.filter((r) => r.won).length / rs.length : null;
    },
    triesHistogram(gameId: string): Record<number, number> {
      const h: Record<number, number> = {};
      for (const r of forGame(gameId)) if (r.won && r.tries != null) h[r.tries] = (h[r.tries] ?? 0) + 1;
      return h;
    },
    guestId: () => state.guestId,
    setDisplayName(name: string) {
      save({ ...state, displayName: name.trim().slice(0, 24) });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
