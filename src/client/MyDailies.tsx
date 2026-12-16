import { useState } from 'react';
import { gameById, playableGames, TAGS } from '../shared/catalog.ts';
import { useStore } from './useStore.ts';

const tagLabel = (t: string) => (t === 'tv' ? 'TV' : t[0].toUpperCase() + t.slice(1));

export function MyDailies({ onPlay }: { onPlay: () => void }) {
  const store = useStore();
  const { dailies } = store.getState();
  const today = store.today();
  const [tag, setTag] = useState<string | null>(null);
  const mine = dailies.map((id) => gameById(id)).filter((g) => !!g && g.status === 'ok');
  const done = mine.filter((g) => store.resultFor(g!.id, today)).length;
  const tags = TAGS.filter((t) => playableGames().some((g) => g.tags.includes(t)));
  const catalog = playableGames().filter((g) => !tag || g.tags.includes(tag));

  return (
    <div className="page">
      <section>
        <div className="section-head">
          <h2>My Dailies</h2>
          {mine.length > 0 && (
            <span className="muted">
              {done}/{mine.length} played today
            </span>
          )}
        </div>
        {mine.length === 0 ? (
          <p className="muted">Nothing here yet. Add games below, or heart them in the feed.</p>
        ) : (
          <ul className="daily-list">
            {mine.map((g, i) => {
              const r = store.resultFor(g!.id, today);
              return (
                <li key={g!.id}>
                  <span className={`dot ${r ? (r.won ? 'win' : 'loss') : ''}`} title={r ? (r.won ? 'Solved today' : 'Missed today') : 'Not played today'}>
                    {r ? (r.won ? '✓' : '✗') : ''}
                  </span>
                  <span className="grow">
                    <b>{g!.name}</b> <span className="muted small">{g!.blurb}</span>
                  </span>
                  <button className="ghost icon" onClick={() => store.moveDaily(g!.id, -1)} disabled={i === 0} aria-label={`Move ${g!.name} up`}>
                    ↑
                  </button>
                  <button className="ghost icon" onClick={() => store.moveDaily(g!.id, 1)} disabled={i === mine.length - 1} aria-label={`Move ${g!.name} down`}>
                    ↓
                  </button>
                  <button className="ghost small" onClick={() => store.removeDaily(g!.id)}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {mine.length > 0 && <button onClick={onPlay}>Play my dailies</button>}
      </section>

      <section>
        <div className="section-head">
          <h2>Add games</h2>
        </div>
        <div className="chips">
          <button className={!tag ? 'chip on' : 'chip'} onClick={() => setTag(null)}>
            All
          </button>
          {tags.map((t) => (
            <button key={t} className={tag === t ? 'chip on' : 'chip'} onClick={() => setTag(t)}>
              {tagLabel(t)}
            </button>
          ))}
        </div>
        <div className="catalog">
          {catalog.map((g) => {
            const added = dailies.includes(g.id);
            return (
              <div className="tile" key={g.id}>
                <b>{g.name}</b>
                <span className="muted small">{g.blurb}</span>
                <div className="tile-foot">
                  <span className="muted small">{g.tags.map(tagLabel).join(' · ')}</span>
                  <button className={added ? 'ghost small' : 'small'} onClick={() => (added ? store.removeDaily(g.id) : store.addDaily(g.id))}>
                    {added ? 'Added ✓' : 'Add'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
