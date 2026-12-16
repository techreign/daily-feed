import { CATALOG, playableGames, searchGames } from '../src/shared/catalog';

describe('catalog', () => {
  it('has unique ids', () => {
    const ids = CATALOG.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('every game has an https url and at least one tag', () => {
    for (const g of CATALOG) {
      expect(g.url.startsWith('https://'), g.id).toBe(true);
      expect(g.tags.length, g.id).toBeGreaterThan(0);
    }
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
  it('launch catalog has the 13 verified games', () => {
    expect(playableGames().map((g) => g.id).sort()).toEqual(
      ['actorle', 'angle', 'connections-unlimited', 'costcodle', 'countryle', 'episode', 'framed', 'globle', 'guessthegame', 'semantle', 'spotle', 'squaredle', 'statle'],
    );
  });
});

describe('searchGames', () => {
  it('matches name, blurb or tag, ignoring case and spacing', () => {
    expect(searchGames('FRAMED').map((g) => g.id)).toContain('framed');
    expect(searchGames('  globle ').map((g) => g.id)).toEqual(['globle']);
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
