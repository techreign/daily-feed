import { createStore, threadKey, type Storage } from '../src/client/store';

function memory(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
const r = (gameId: string, day: string, won: boolean, tries: number | null = 3) =>
  ({ gameId, day, puzzle: null, won, tries, maxTries: 6, grid: null });

describe('store', () => {
  it('liking adds to My Dailies; unliking keeps it there', () => {
    const s = createStore(memory());
    s.toggleLike('framed');
    expect(s.getState().liked).toEqual(['framed']);
    expect(s.getState().dailies).toEqual(['framed']);
    s.toggleLike('framed');
    expect(s.getState().liked).toEqual([]);
    expect(s.getState().dailies).toEqual(['framed']);
  });
  it('add, move and remove dailies', () => {
    const s = createStore(memory());
    s.addDaily('a'); s.addDaily('b'); s.addDaily('a');
    expect(s.getState().dailies).toEqual(['a', 'b']);
    s.moveDaily('b', -1);
    expect(s.getState().dailies).toEqual(['b', 'a']);
    s.moveDaily('b', -1);
    expect(s.getState().dailies).toEqual(['b', 'a']);
    s.removeDaily('b');
    expect(s.getState().dailies).toEqual(['a']);
  });
  it('logging the same game and day twice keeps one result (the latest)', () => {
    const s = createStore(memory());
    s.logResult(r('framed', '2026-12-16', false));
    s.logResult(r('framed', '2026-12-16', true, 2));
    const res = s.results().filter((x) => x.gameId === 'framed');
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({ won: true, tries: 2 });
  });
  it('streak counts consecutive won days ending today or yesterday', () => {
    const s = createStore(memory(), () => new Date('2026-12-16T12:00:00'));
    s.logResult(r('g', '2026-12-13', true));
    s.logResult(r('g', '2026-12-14', true));
    s.logResult(r('g', '2026-12-15', true));
    expect(s.streak('g')).toBe(3);
    s.logResult(r('g', '2026-12-16', false));
    expect(s.streak('g')).toBe(0);
  });
  it('streak is 0 when the last win is older than yesterday', () => {
    const s = createStore(memory(), () => new Date('2026-12-16T12:00:00'));
    s.logResult(r('g', '2026-12-10', true));
    expect(s.streak('g')).toBe(0);
    expect(s.bestStreak('g')).toBe(1);
  });
  it('best streak, win rate and tries histogram', () => {
    const s = createStore(memory());
    s.logResult(r('g', '2026-12-01', true, 2));
    s.logResult(r('g', '2026-12-02', true, 2));
    s.logResult(r('g', '2026-12-03', false, 6));
    s.logResult(r('g', '2026-12-04', true, 4));
    expect(s.bestStreak('g')).toBe(2);
    expect(s.winRate('g')).toBe(0.75);
    expect(s.triesHistogram('g')).toEqual({ 2: 2, 4: 1 });
  });
  it('win rate is null with no results', () => {
    expect(createStore(memory()).winRate('g')).toBeNull();
  });
  it('persists across store instances and keeps a stable guest id', () => {
    const mem = memory();
    const a = createStore(mem);
    a.toggleLike('framed');
    a.setDisplayName('pat');
    const b = createStore(mem);
    expect(b.getState().liked).toEqual(['framed']);
    expect(b.getState().displayName).toBe('pat');
    expect(b.guestId()).toBe(a.guestId());
    expect(a.guestId()).toMatch(/^[a-z0-9-]{16,}$/);
  });
  it('survives corrupt stored data', () => {
    const mem = memory();
    mem.setItem('daily-feed:v1', '{not json');
    expect(createStore(mem).getState().dailies).toEqual([]);
  });
  it('threadKey uses the puzzle number when present, else the day', () => {
    expect(threadKey({ puzzle: '1741', day: '2026-12-16' })).toBe('p1741');
    expect(threadKey({ puzzle: null, day: '2026-12-16' })).toBe('2026-12-16');
  });
  it('today() is the local date', () => {
    const s = createStore(memory(), () => new Date('2026-12-16T23:30:00'));
    expect(s.today()).toBe('2026-12-16');
  });
  it('resultFor finds a game result for a day', () => {
    const s = createStore(memory());
    s.logResult(r('framed', '2026-12-16', true));
    expect(s.resultFor('framed', '2026-12-16')?.won).toBe(true);
    expect(s.resultFor('framed', '2026-12-15')).toBeUndefined();
  });
});
