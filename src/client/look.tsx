import type { CSSProperties } from 'react';
import { CATALOG } from '../shared/catalog.ts';

// A calm, curated set of accents: each game keeps the same one everywhere.
const ACCENTS = ['#7c8cff', '#ff7a8a', '#3ccf9a', '#f2b84c', '#5cc8ff', '#c08cff', '#ff9a5c', '#9ad65c'];

export function accentFor(id: string): string {
  const i = CATALOG.findIndex((g) => g.id === id);
  return ACCENTS[(i < 0 ? 0 : i) % ACCENTS.length];
}

export const accentStyle = (id: string) => ({ '--accent-game': accentFor(id) }) as CSSProperties;

/** Rounded square with the game's first letter in its accent colour. */
export function Badge({ id, name, size = 36 }: { id: string; name: string; size?: number }) {
  return (
    <span className="badge" style={{ ...accentStyle(id), width: size, height: size, fontSize: size * 0.46 }} aria-hidden>
      {name[0]}
    </span>
  );
}

type IconName = 'heart' | 'heart-fill' | 'chat' | 'plus' | 'check' | 'up' | 'down' | 'external' | 'close' | 'download';

const PATHS: Record<IconName, string> = {
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  'heart-fill': 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  chat: 'M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16h0.5A2.5 2.5 0 0 1 5 13.5z',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  external: 'M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4',
  close: 'M6 6l12 12M18 6L6 18',
  download: 'M12 4v11M7 10l5 5 5-5M5 19h14',
};

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const filled = name === 'heart-fill';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
