import { useEffect, useMemo, useRef, useState } from 'react';
import { gameById, playableGames, type Game } from '../shared/catalog.ts';
import { api } from './api.ts';
import type { Open } from './App.tsx';
import { useStore } from './useStore.ts';

type Mode = 'discover' | 'mine';

export function Feed({ onOpen }: { onOpen: (o: Open) => void }) {
  const store = useStore();
  const { dailies, liked } = store.getState();
  const today = store.today();
  const [mode, setMode] = useState<Mode>(() => (dailies.length ? 'mine' : 'discover'));
  const games = useMemo<Game[]>(
    () => (mode === 'mine' ? dailies.map((id) => gameById(id)).filter((g): g is Game => !!g && g.status === 'ok') : playableGames()),
    [mode, dailies],
  );
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const touched = useRef<Set<string>>(new Set());
  const [nudge, setNudge] = useState<string | null>(null);

  // Which card is on screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll('.card').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [games]);

  // Load the current card's game and its neighbours; keep ones already loaded.
  useEffect(() => {
    setLoaded((prev) => {
      const next = new Set(prev);
      for (const i of [active - 1, active, active + 1]) if (games[i]) next.add(games[i].id);
      return next;
    });
  }, [active, games]);

  // Clicking into a game moves focus into its frame: remember that game was played.
  useEffect(() => {
    const onBlur = () =>
      setTimeout(() => {
        const el = document.activeElement;
        if (el instanceof HTMLIFrameElement && el.dataset.game) touched.current.add(el.dataset.game);
      });
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, []);

  // Swiping past a game you played without logging it: offer to log it.
  const prevActive = useRef(0);
  useEffect(() => {
    const left = games[prevActive.current];
    prevActive.current = active;
    if (left && left.id !== games[active]?.id && touched.current.has(left.id) && !store.resultFor(left.id, today)) {
      touched.current.delete(left.id);
      setNudge(left.id);
    }
  }, [active]);

  useEffect(() => {
    const load = () =>
      api
        .counts(games.map((g) => `${g.id}:${today}`))
        .then(setCounts)
        .catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [games, today]);

  const go = (dir: -1 | 1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ top: dir * el.clientHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowDown' || e.key === 'j') go(1);
      if (e.key === 'ArrowUp' || e.key === 'k') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="feed-wrap">
      <div className="mode">
        <button className={mode === 'mine' ? 'on' : ''} onClick={() => setMode('mine')}>
          My Dailies
        </button>
        <button className={mode === 'discover' ? 'on' : ''} onClick={() => setMode('discover')}>
          Discover
        </button>
      </div>
      {games.length === 0 ? (
        <div className="empty">
          <p>Your dailies are empty.</p>
          <p className="muted">Heart games in Discover, or add them from My Dailies.</p>
          <button onClick={() => setMode('discover')}>Browse Discover</button>
        </div>
      ) : (
        <div className="feed" ref={scroller}>
          {games.map((g, i) => {
            const played = store.resultFor(g.id, today);
            return (
              <section className="card" key={g.id} data-index={i}>
                <div className="card-head">
                  <div>
                    <div className="game-name">
                      {g.name}
                      {played && <span className={`pill ${played.won ? 'win' : 'loss'}`}>{played.won ? `Solved${played.tries ? ' · ' + played.tries : ''}` : 'Missed'}</span>}
                    </div>
                    <div className="muted small">{g.blurb}</div>
                  </div>
                  <a className="ghost small" href={g.url} target="_blank" rel="noreferrer">
                    {new URL(g.url).hostname.replace(/^www\./, '')} ↗
                  </a>
                </div>
                <div className="card-body">
                  <div className="frame">
                    {loaded.has(g.id) ? (
                      <iframe
                        data-game={g.id}
                        src={g.url}
                        title={g.name}
                        allow="clipboard-write; autoplay; fullscreen"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
                      />
                    ) : (
                      <div className="frame-placeholder">{g.name}</div>
                    )}
                  </div>
                  <div className="rail">
                    <button className={`rail-btn ${liked.includes(g.id) ? 'liked' : ''}`} onClick={() => store.toggleLike(g.id)} title="Like (adds to My Dailies)">
                      <span>{liked.includes(g.id) ? '♥' : '♡'}</span>
                      <small>Like</small>
                    </button>
                    <button className="rail-btn" onClick={() => onOpen({ kind: 'thread', gameId: g.id, day: today })} title="Today's discussion">
                      <span>💬</span>
                      <small>{counts[`${g.id}:${today}`] ?? 0}</small>
                    </button>
                    <button className="rail-btn" onClick={() => onOpen({ kind: 'log', gameId: g.id })} title="Log your result">
                      <span>{played ? '✓' : '＋'}</span>
                      <small>{played ? 'Logged' : 'Log'}</small>
                    </button>
                    <div className="rail-nav">
                      <button className="rail-btn" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous game">
                        ↑
                      </button>
                      <button className="rail-btn" onClick={() => go(1)} disabled={i === games.length - 1} aria-label="Next game">
                        ↓
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
      {nudge && (
        <div className="toast">
          <span>Log your {gameById(nudge)?.name} result?</span>
          <button
            onClick={() => {
              onOpen({ kind: 'log', gameId: nudge });
              setNudge(null);
            }}
          >
            Log it
          </button>
          <button className="ghost" onClick={() => setNudge(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
