import { parseShare, detectGame } from '../src/shared/parse';

const FRAMED_WIN = 'Framed #1741\n🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛\n\nhttps://framed.wtf';
const FRAMED_LOSS = 'Framed #1741\n🎥 🟥 🟥 🟥 🟥 🟥 🟥\n\nhttps://framed.wtf';
const GTG_WIN = '#GuessTheGame #1677\n\n🎮 🟥 🟨 🟩 ⬜ ⬜ ⬜\n\n#ScreenshotSleuth\nhttps://guessthe.game/p/1677';
const GLOBLE = '🌎 Dec 16, 2026 🌍\n🔥 3 | Avg. Guesses: 6.5\n🟧🟨🟩 = 7\n\nhttps://globle-game.com\n#globle';
const SEMANTLE = 'I solved Semantle #1762 in 45 guesses. My first guess had a similarity of 12.3.';
const COSTCODLE_WIN = 'Costcodle #312 3/6\n⬆️🟥\n⬇️🟨\n✅\nhttps://costcodle.com';
const COSTCODLE_LOSS = 'Costcodle #312 X/6\nhttps://costcodle.com';
const CONNECTIONS_WIN = 'Connections Unlimited\nPuzzle #1284\n🟨🟨🟨🟨\n🟩🟦🟩🟩\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪';
const CONNECTIONS_LOSS = 'Connections Unlimited\nPuzzle #1284\n🟨🟩🟨🟨\n🟩🟦🟩🟩\n🟨🟨🟨🟨\n🟦🟪🟦🟦\n🟦🟪🟦🟪';

describe('parseShare', () => {
  it('Framed win: tries = position of the green square', () => {
    expect(parseShare('framed', FRAMED_WIN)).toMatchObject({ gameId: 'framed', puzzle: '1741', won: true, tries: 3, maxTries: 6 });
  });
  it('Framed loss: no green square', () => {
    expect(parseShare('framed', FRAMED_LOSS)).toMatchObject({ won: false, tries: 6 });
  });
  it('GuessTheGame win with a yellow before green', () => {
    expect(parseShare('guessthegame', GTG_WIN)).toMatchObject({ puzzle: '1677', won: true, tries: 3 });
  });
  it('Globle: "= N" is the number of guesses, always a win', () => {
    expect(parseShare('globle', GLOBLE)).toMatchObject({ won: true, tries: 7, puzzle: null });
  });
  it('Semantle: "in N guesses"', () => {
    expect(parseShare('semantle', SEMANTLE)).toMatchObject({ won: true, tries: 45, puzzle: '1762' });
  });
  it('N/M score', () => {
    expect(parseShare('costcodle', COSTCODLE_WIN)).toMatchObject({ won: true, tries: 3, maxTries: 6, puzzle: '312' });
  });
  it('X/M score is a loss', () => {
    expect(parseShare('costcodle', COSTCODLE_LOSS)).toMatchObject({ won: false, tries: 6, maxTries: 6 });
  });
  it('Connections win: four one-colour rows; tries = rows', () => {
    expect(parseShare('connections-unlimited', CONNECTIONS_WIN)).toMatchObject({ won: true, tries: 5, puzzle: '1284' });
  });
  it('Connections loss: fewer than four one-colour rows', () => {
    expect(parseShare('connections-unlimited', CONNECTIONS_LOSS)).toMatchObject({ won: false });
  });
  it('keeps the emoji grid', () => {
    const r = parseShare('framed', FRAMED_WIN);
    expect('grid' in r && r.grid).toBe('🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛');
  });
  it("rejects another game's result", () => {
    expect(parseShare('framed', GTG_WIN)).toEqual({ error: "That looks like a GuessTheGame result, not Framed." });
  });
  it('rejects junk text', () => {
    expect(parseShare('framed', 'hello there')).toEqual({ error: "Couldn't read a result from that. You can log it by hand." });
    expect(parseShare('framed', '   ')).toEqual({ error: "Couldn't read a result from that. You can log it by hand." });
  });
});

describe('detectGame', () => {
  it('finds the game from its name or link', () => {
    expect(detectGame(FRAMED_WIN)).toBe('framed');
    expect(detectGame(GTG_WIN)).toBe('guessthegame');
    expect(detectGame(GLOBLE)).toBe('globle');
    expect(detectGame(CONNECTIONS_WIN)).toBe('connections-unlimited');
    expect(detectGame('nothing here')).toBeNull();
  });
});
