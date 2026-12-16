import { useState } from 'react';
import { CATALOG, gameById, searchGames, tagLabel, TAGS } from '../shared/catalog.ts';
import { accentStyle, Badge, Icon } from './look.tsx';
import { useStore } from './useStore.ts';


export function MyDailies({ onPlay, onSuggest }: { onPlay: () => void; onSuggest: () => void }) {
  const store = useStore();
  const { dailies } = store.getState();
  const today = store.today();
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(48);
  const mine = dailies.map((id) => gameById(id)).filter((g) => !!g && g.status === 'ok');
  const done = mine.filter((g) => store.resultFor(g!.id, today)).length;
  const results = searchGames(query, tag);
  const playableCount = CATALOG.filter((g) => g.status === 'ok').length;

  return (
    <div className="page">
      <section>
        <div className="section-head">
          <div>
            <h1>My Dailies</h1>
            {mine.length > 0 && (
              <p className="muted small sub">
                {done} of {mine.length} played today
              </p>
            )}
          </div>
          {mine.length > 0 && <button onClick={onPlay}>Play my dailies</button>}
        </div>
        {mine.length > 0 && (
          <div className="progress" aria-hidden>
            <i style={{ width: `${(done / mine.length) * 100}%` }} />
          </div>
        )}
        {mine.length === 0 ? (
          <p className="muted empty-note">Nothing here yet. Search below, or heart games in the feed.</p>
        ) : (
          <ul className="daily-list">
            {mine.map((g, i) => {
              const r = store.resultFor(g!.id, today);
              return (
                <li key={g!.id} style={accentStyle(g!.id)}>
                  <Badge id={g!.id} name={g!.name} />
                  <span className="grow">
                    <b>{g!.name}</b>
                    <span className="muted small">{g!.blurb}</span>
                  </span>
                  <span className={`status ${r ? (r.won ? 'win' : 'loss') : ''}`}>{r ? (r.won ? `Solved${r.tries ? ' in ' + r.tries : ''}` : 'Missed') : 'Not played'}</span>
                  <span className="row-actions">
                    <button className="ghost icon" onClick={() => store.moveDaily(g!.id, -1)} disabled={i === 0} aria-label={`Move ${g!.name} up`}>
                      <Icon name="up" size={16} />
                    </button>
                    <button className="ghost icon" onClick={() => store.moveDaily(g!.id, 1)} disabled={i === mine.length - 1} aria-label={`Move ${g!.name} down`}>
                      <Icon name="down" size={16} />
                    </button>
                    <button className="ghost icon" onClick={() => store.removeDaily(g!.id)} aria-label={`Remove ${g!.name}`} title="Remove">
                      <Icon name="close" size={16} />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <div className="section-head">
          <div>
            <h1>Find dailies</h1>
            <p className="muted small sub">{CATALOG.length} games in the library · {playableCount} play right in the feed</p>
          </div>
          <button className="ghost small" onClick={onSuggest}>
            <Icon name="plus" size={14} /> Suggest a daily
          </button>
        </div>
        <div className="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
          <input type="search" placeholder="Search by name, topic or tag" value={query} onChange={(e) => {
              setQuery(e.target.value);
              setShown(48);
            }} aria-label="Search dailies" />
        </div>
        <div className="chips">
          <button className={!tag ? 'chip on' : 'chip'} onClick={() => {
            setTag(null);
            setShown(48);
          }}>
            All
          </button>
          {TAGS.map((t) => (
            <button key={t} className={tag === t ? 'chip on' : 'chip'} onClick={() => {
                setTag(tag === t ? null : t);
                setShown(48);
              }}>
              {tagLabel(t)}
            </button>
          ))}
        </div>
        {results.length === 0 ? (
          <div className="card-box suggest-box">
            <div>
              <b>No dailies match “{query.trim()}”.</b>
              <p className="muted small">If it's a daily we don't have yet, tell us and we'll add it.</p>
            </div>
            <button className="small" onClick={onSuggest}>
              Suggest a daily
            </button>
          </div>
        ) : (
          <div className="catalog">
            {results.slice(0, shown).map((g) => {
              const added = dailies.includes(g.id);
              const blocked = g.status === 'blocked';
              return (
                <div className="tile" key={g.id} style={accentStyle(g.id)}>
                  <div className="tile-top">
                    <Badge id={g.id} name={g.name} />
                    <span className="grow">
                      <b>{g.name}</b>
                      <span className="muted small">{g.tags.map(tagLabel).join(' · ')}</span>
                    </span>
                  </div>
                  <span className="muted small">{g.blurb}</span>
                  <div className="tile-foot">
                    {blocked ? (
                      <>
                        <span className="muted small">Opens in a new tab</span>
                        <a className="ghost small" href={g.url} target="_blank" rel="noreferrer">
                          Open <Icon name="external" size={14} />
                        </a>
                      </>
                    ) : (
                      <>
                        <span className="muted small">Plays in the feed</span>
                        <button className={added ? 'ghost small' : 'small'} onClick={() => (added ? store.removeDaily(g.id) : store.addDaily(g.id))}>
                          {added ? (
                            <>
                              <Icon name="check" size={14} /> Added
                            </>
                          ) : (
                            <>
                              <Icon name="plus" size={14} /> Add
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {results.length > shown && (
          <div className="more">
            <button className="ghost" onClick={() => setShown(shown + 96)}>
              Show more ({results.length - shown} left)
            </button>
          </div>
        )}
        {results.length > 0 && (
          <div className="card-box suggest-box">
            <div>
              <b>Missing a daily you play?</b>
              <p className="muted small">Send it in and we'll add it to the library.</p>
            </div>
            <button className="small" onClick={onSuggest}>
              Suggest a daily
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
