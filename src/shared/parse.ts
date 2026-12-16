import { CATALOG, gameById } from './catalog.ts';

export type ParsedResult = {
  gameId: string;
  puzzle: string | null;
  won: boolean;
  tries: number | null;
  maxTries: number | null;
  grid: string | null;
};

export type ParseError = { error: string };

const NOT_READABLE = "Couldn't read a result from that. You can log it by hand.";

// How each game's share text names itself (name or link). Order matters:
// more specific names first.
const SIGNATURES: [string, RegExp][] = [
  ['connections-unlimited', /connections/i],
  ['guessthegame', /guessthegame|guessthe\.game/i],
  ['framed', /\bframed\b|framed\.wtf/i],
  ['episode', /\bepisode\b|episode\.wtf/i],
  ['actorle', /actorle/i],
  ['globle', /globle/i],
  ['countryle', /countryle/i],
  ['angle', /#angle\b|angle\.wtf/i],
  ['costcodle', /costcodle/i],
  ['semantle', /semantle/i],
  ['squaredle', /squaredle/i],
  ['spotle', /spotle/i],
  ['statle', /statle/i],
];

export function detectGame(text: string): string | null {
  for (const [id, re] of SIGNATURES) if (re.test(text)) return id;
  return null;
}

const SQUARE = /[🟥🟧🟨🟩🟦🟪⬛⬜🟫]/u;

function emojiLines(text: string): string[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => SQUARE.test(l));
}

function squares(line: string): string[] {
  return Array.from(line).filter((c) => SQUARE.test(c));
}

function puzzleNumber(text: string): string | null {
  const m = text.match(/#\s?(\d+)/) ?? text.match(/puzzle\s+#?(\d+)/i);
  return m ? m[1] : null;
}

type Score = { won: boolean; tries: number | null; maxTries: number | null };

function connectionsScore(lines: string[]): Score | null {
  const rows = lines.map(squares).filter((r) => r.length === 4);
  if (rows.length === 0) return null;
  const solved = rows.filter((r) => r.every((c) => c === r[0])).length;
  return { won: solved === 4, tries: rows.length, maxTries: null };
}

/** A frame row like "🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛": the green square's position is the tries. */
function frameRowScore(lines: string[]): Score | null {
  for (const line of lines) {
    const row = squares(line);
    if (row.length < 2) continue;
    const green = row.indexOf('🟩');
    if (green >= 0) return { won: true, tries: green + 1, maxTries: row.length };
    const used = row.filter((c) => c === '🟥' || c === '🟨' || c === '🟧').length;
    if (used > 0) return { won: false, tries: used, maxTries: row.length };
  }
  return null;
}

function textScore(text: string): Score | null {
  const frac = text.match(/(?:^|\s)(\d+|X)\s*\/\s*(\d+)(?!\s*%)/i);
  if (frac) {
    const max = Number(frac[2]);
    if (frac[1].toUpperCase() === 'X') return { won: false, tries: max, maxTries: max };
    return { won: true, tries: Number(frac[1]), maxTries: max };
  }
  const inN = text.match(/in (\d+) (?:tries|guesses|guess|try)/i);
  if (inN) return { won: true, tries: Number(inN[1]), maxTries: null };
  const eq = text.match(/=\s*(\d+)/);
  if (eq) return { won: true, tries: Number(eq[1]), maxTries: null };
  return null;
}

export function parseShare(gameId: string, text: string): ParsedResult | ParseError {
  const game = gameById(gameId);
  const detected = detectGame(text);
  if (detected && detected !== gameId) {
    const other = CATALOG.find((g) => g.id === detected)?.name ?? detected;
    return { error: `That looks like a ${other} result, not ${game?.name ?? gameId}.` };
  }
  const lines = emojiLines(text);
  const score =
    (gameId === 'connections-unlimited' ? connectionsScore(lines) : null) ?? textScore(text) ?? frameRowScore(lines);
  if (!score) return { error: NOT_READABLE };
  return {
    gameId,
    puzzle: puzzleNumber(text),
    won: score.won,
    tries: score.tries,
    maxTries: score.maxTries ?? game?.maxTries ?? null,
    grid: lines.length ? lines.join('\n') : null,
  };
}
