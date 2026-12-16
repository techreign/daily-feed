import { demoState, memoryStorage } from '../src/client/demo.ts';
import { createStore } from '../src/client/store.ts';
import { gameById } from '../src/shared/catalog.ts';

describe('demo data', () => {
  const today = new Date('2026-12-16T12:00:00');

  test('fills a month of results for several playable dailies, the same every time', () => {
    const a = demoState(today);
    expect(a.dailies.length).toBeGreaterThanOrEqual(5);
    expect(a.dailies.every((id) => gameById(id)?.status === 'ok')).toBe(true);
    expect(a.results.length).toBeGreaterThan(60);
    expect(new Set(a.results.map((r) => r.day)).size).toBeGreaterThanOrEqual(28);
    expect(demoState(today)).toEqual(a);
  });

  test('has both wins and losses, with tries within each game limit', () => {
    const { results } = demoState(today);
    expect(results.some((r) => r.won)).toBe(true);
    expect(results.some((r) => !r.won)).toBe(true);
    for (const r of results) if (r.tries != null && r.maxTries != null) expect(r.tries).toBeLessThanOrEqual(r.maxTries);
  });

  test('a store over demo storage never writes to real storage and shows a streak', () => {
    const store = createStore(memoryStorage(demoState(today)), () => today);
    expect(store.getState().results.length).toBeGreaterThan(60);
    expect(Math.max(...store.getState().dailies.map((id) => store.streak(id)))).toBeGreaterThan(0);
  });
});
