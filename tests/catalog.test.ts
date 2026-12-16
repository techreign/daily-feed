import { CATALOG, discoverOrder, playableGames, searchGames, siteKey } from '../src/shared/catalog';

describe('catalog', () => {
  it('has unique ids', () => {
    const ids = CATALOG.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('every game has a web link and at least one tag', () => {
    for (const g of CATALOG) {
      expect(/^https?:\/\//.test(g.url), g.id).toBe(true);
      expect(g.tags.length, g.id).toBeGreaterThan(0);
    }
  });
  it('only https games play in the feed (an http page cannot show inside an https one)', () => {
    for (const g of playableGames()) expect(g.url.startsWith('https://'), g.id).toBe(true);
  });
  it('playableGames excludes blocked games', () => {
    const blocked = CATALOG.filter((g) => g.status === 'blocked').map((g) => g.id);
    const playable = playableGames().map((g) => g.id);
    for (const id of blocked) expect(playable).not.toContain(id);
    expect(playable.length).toBe(CATALOG.length - blocked.length);
  });
});

describe('games that refuse to run in a frame', () => {
  it('are never playable, even if headers say ok', async () => {
    const { FRAME_REFUSERS } = await import('../src/shared/catalog');
    const playable = playableGames().map((g) => g.id);
    expect(FRAME_REFUSERS).toContain('loldle');
    for (const id of FRAME_REFUSERS) expect(playable).not.toContain(id);
  });
  it('the hand-picked list keeps its 13 verified games', () => {
    expect(playableGames().filter((g) => !g.library).map((g) => g.id).sort()).toEqual(
      ['actorle', 'angle', 'connections-unlimited', 'costcodle', 'countryle', 'episode', 'framed', 'globle', 'guessthegame', 'semantle', 'spotle', 'squaredle', 'statle'],
    );
  });
});

describe('searchGames', () => {
  it('matches name, blurb or tag, ignoring case and spacing', () => {
    expect(searchGames('FRAMED').map((g) => g.id)).toContain('framed');
    expect(searchGames('  globle ')[0].id).toBe('globle');
    expect(searchGames('geography').length).toBeGreaterThan(1);
  });
  it('searches the whole dataset, playable games first', () => {
    const hits = searchGames('dle');
    expect(hits.some((g) => g.status === 'blocked')).toBe(true);
    const firstBlocked = hits.findIndex((g) => g.status === 'blocked');
    expect(hits.slice(firstBlocked).every((g) => g.status === 'blocked')).toBe(true);
  });
  it('ranks name matches above blurb matches, and filters by tag', () => {
    expect(searchGames('loldle')[0].id).toBe('loldle');
    const movies = searchGames('', 'movies');
    expect(movies.length).toBeGreaterThan(0);
    expect(movies.every((g) => g.tags.includes('movies'))).toBe(true);
    expect(searchGames('zzzz-nothing')).toEqual([]);
  });
});

describe('library', () => {
  it('lists each site once', () => {
    const keys = CATALOG.map((g) => siteKey(g.url));
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });
  it('every game has a short blurb of our own and a known tag', () => {
    const known = new Set(['league', 'gaming', 'anime', 'movies', 'tv', 'geography', 'history', 'math', 'logic', 'shopping', 'words', 'music', 'trivia', 'sports', 'science', 'estimation', 'shapes', 'cards', 'colors', 'arcade', 'food', 'cars', 'misc']);
    for (const g of CATALOG) {
      expect(g.blurb.length, g.id).toBeGreaterThan(5);
      expect(g.blurb.length, g.id).toBeLessThanOrEqual(80);
      for (const t of g.tags) expect(known.has(t), `${g.id} ${t}`).toBe(true);
    }
  });
});

describe('discoverOrder', () => {
  it('starts with the hand-picked games, then every other playable game once', () => {
    const order = discoverOrder('2026-12-16');
    const picked = playableGames().filter((g) => !g.library);
    expect(order.slice(0, picked.length).map((g) => g.id)).toEqual(picked.map((g) => g.id));
    expect(new Set(order.map((g) => g.id)).size).toBe(playableGames().length);
    expect(order.length).toBe(playableGames().length);
  });
  it('is the same all day and changes between days', () => {
    expect(discoverOrder('2026-12-16').map((g) => g.id)).toEqual(discoverOrder('2026-12-16').map((g) => g.id));
    const lib = (d: string) => discoverOrder(d).filter((g) => g.library).map((g) => g.id);
    if (lib('2026-12-16').length > 3) expect(lib('2026-12-17')).not.toEqual(lib('2026-12-16'));
  });
});
