import { useEffect, useRef, useState } from 'react';
import { gameById } from '../shared/catalog.ts';
import type { Open } from './App.tsx';
import { Modal } from './Modal.tsx';
import { localDate, type StoredResult } from './store.ts';
import { downloadTrackerImage } from './shareImage.ts';
import { useStore } from './useStore.ts';
import { accentStyle, Badge, Icon } from './look.tsx';

const DAYS = 21;

export function lastDays(today: string, n: number): string[] {
  const out: string[] = [];
  const d = new Date(today + 'T12:00:00');
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    out.push(localDate(x));
  }
  return out;
}

export function Tracker({ onOpen }: { onOpen: (o: Open) => void }) {
  const store = useStore();
  const { dailies, results } = store.getState();
  const today = store.today();
  const days = lastDays(today, DAYS);
  const ids = [...new Set([...dailies, ...results.map((r) => r.gameId)])].filter((id) => gameById(id));
  const [cell, setCell] = useState<StoredResult | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  // Start at today (the right edge) on narrow screens.
  useEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = scroll.current.scrollWidth;
  }, []);

  if (ids.length === 0) {
    return (
      <div className="page">
        <h1>Tracker</h1>
        <p className="muted empty-note">Log a result from any game in the feed and it shows up here: wins, losses, tries and streaks.</p>
      </div>
    );
  }

  const rows = ids.map((id) => ({ id, name: gameById(id)!.name, streak: store.streak(id), rate: store.winRate(id) }));

  return (
    <div className="page wide">
      <div className="section-head">
        <div>
          <h1>Tracker</h1>
          <p className="muted small sub">Last {DAYS} days. Tap a square for the details.</p>
        </div>
        <button className="ghost small" onClick={() => downloadTrackerImage(rows.map((r) => ({ ...r, cells: days.map((d) => store.resultFor(r.id, d) ?? null) })), days)}>
          <Icon name="download" size={16} /> <span className="btn-label">Download image</span>
        </button>
      </div>
      <div className="summary">
        <div>
          <b>{results.length}</b>
          <span>played</span>
        </div>
        <div>
          <b>{results.length ? Math.round((results.filter((r) => r.won).length / results.length) * 100) + '%' : '–'}</b>
          <span>solved</span>
        </div>
        <div>
          <b>{days.filter((d) => results.some((r) => r.day === d)).length}</b>
          <span>active days</span>
        </div>
        <div>
          <b>{Math.max(0, ...rows.map((r) => r.streak))}</b>
          <span>top streak</span>
        </div>
      </div>
      <div className="tracker-scroll" ref={scroll}>
        <table className="tracker">
          <thead>
            <tr>
              <th />
              {days.map((d) => (
                <th key={d} className={d === today ? 'today' : ''}>
                  <span className="wd">{new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                  <br />
                  {Number(d.slice(8))}
                </th>
              ))}
              <th>Streak</th>
              <th>Win %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th className="game-cell" style={accentStyle(r.id)}>
                  <button className="link game-link" onClick={() => setHistory(r.id)}>
                    <Badge id={r.id} name={r.name} size={26} />
                    <span>{r.name}</span>
                  </button>
                </th>
                {days.map((d) => {
                  const res = store.resultFor(r.id, d);
                  return (
                    <td key={d}>
                      {res ? (
                        <button className={`cell ${res.won ? 'win' : 'loss'}`} onClick={() => setCell(res)} aria-label={`${r.name} ${d}: ${res.won ? 'solved' : 'missed'}`}>
                          {res.won ? '✓' : '✗'}
                        </button>
                      ) : (
                        <span className="cell none" />
                      )}
                    </td>
                  );
                })}
                <td className="num">{r.streak ? `${r.streak} day${r.streak === 1 ? '' : 's'}` : '–'}</td>
                <td className="num">{r.rate == null ? '–' : Math.round(r.rate * 100) + '%'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {cell && (
        <Modal title={`${gameById(cell.gameId)!.name} · ${new Date(cell.day + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`} onClose={() => setCell(null)}>
          <p className="big-result">{cell.won ? 'Solved' : 'Missed'}</p>
          <p>
            {cell.tries != null ? `${cell.tries}${cell.maxTries ? ' / ' + cell.maxTries : ''} tries` : 'Tries not recorded'}
            {cell.puzzle && <span className="muted"> · puzzle #{cell.puzzle}</span>}
          </p>
          {cell.grid && <pre className="grid">{cell.grid}</pre>}
          <button
            onClick={() => {
              setCell(null);
              onOpen({ kind: 'thread', gameId: cell.gameId, day: cell.day });
            }}
          >
            Open that day's discussion
          </button>
        </Modal>
      )}

      {history && <GameHistory id={history} onClose={() => setHistory(null)} />}
    </div>
  );
}

function GameHistory({ id, onClose }: { id: string; onClose: () => void }) {
  const store = useStore();
  const hist = store.triesHistogram(id);
  const rs = store.results().filter((r) => r.gameId === id);
  const wins = rs.filter((r) => r.won && r.tries != null);
  const avg = wins.length ? wins.reduce((s, r) => s + (r.tries ?? 0), 0) / wins.length : null;
  const maxTries = Math.max(...Object.keys(hist).map(Number), gameById(id)!.maxTries ?? 0, 1);
  const peak = Math.max(1, ...Object.values(hist));
  const rate = store.winRate(id);
  return (
    <Modal title={gameById(id)!.name} onClose={onClose}>
      <div className="stats">
        <div>
          <b>{rs.length}</b>
          <span>played</span>
        </div>
        <div>
          <b>{rate == null ? '–' : Math.round(rate * 100) + '%'}</b>
          <span>win rate</span>
        </div>
        <div>
          <b>{store.streak(id)}</b>
          <span>streak</span>
        </div>
        <div>
          <b>{store.bestStreak(id)}</b>
          <span>best</span>
        </div>
        <div>
          <b>{avg == null ? '–' : avg.toFixed(1)}</b>
          <span>avg tries</span>
        </div>
      </div>
      <h3>Tries when solved</h3>
      {wins.length === 0 ? (
        <p className="muted">No solves with a try count yet.</p>
      ) : (
        <div className="hist">
          {Array.from({ length: Math.min(maxTries, 20) }, (_, i) => i + 1).map((t) => (
            <div className="hist-row" key={t}>
              <span>{t}</span>
              <div className="bar" style={{ width: `${((hist[t] ?? 0) / peak) * 100}%` }}>
                {hist[t] ?? 0}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
