import { useState } from 'react';
import { gameById } from '../shared/catalog.ts';
import { parseShare, type ParsedResult } from '../shared/parse.ts';
import { Modal } from './Modal.tsx';
import { useStore } from './useStore.ts';

export function ResultPrompt({ gameId, onClose, onDiscuss }: { gameId: string; onClose: () => void; onDiscuss: (day: string) => void }) {
  const store = useStore();
  const game = gameById(gameId)!;
  const today = store.today();
  const existing = store.resultFor(gameId, today);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [manual, setManual] = useState(false);
  const [won, setWon] = useState(true);
  const [tries, setTries] = useState('');
  const [saved, setSaved] = useState<ParsedResult | null>(null);

  const save = (r: ParsedResult) => {
    store.logResult({ ...r, day: today });
    setSaved(r);
  };

  const read = (value = text) => {
    const r = parseShare(gameId, value);
    if ('error' in r) {
      setError(r.error);
      return;
    }
    setError('');
    save(r);
  };

  const pasteClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText();
      setText(t);
      read(t);
    } catch {
      setError('Your browser blocked reading the clipboard. Paste into the box instead.');
    }
  };

  if (saved) {
    return (
      <Modal title={`${game.name} logged`} onClose={onClose}>
        <p className="big-result">{saved.won ? `Solved${saved.tries ? ` in ${saved.tries}` : ''}${saved.maxTries ? `/${saved.maxTries}` : ''}` : 'Missed today'}</p>
        {saved.grid && <pre className="grid">{saved.grid}</pre>}
        <div className="row">
          <button onClick={() => onDiscuss(today)}>Share in today's thread</button>
          <button className="ghost" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Log today's ${game.name}`} onClose={onClose}>
      {existing && <p className="muted small">Already logged today ({existing.won ? 'solved' : 'missed'}). Logging again replaces it.</p>}
      {!manual ? (
        <>
          <p className="muted">Tap the game's Share button, then paste the result here.</p>
          <textarea
            autoFocus
            rows={6}
            value={text}
            placeholder={`${game.name} #123\n🟥 🟥 🟩 ⬛ ⬛ ⬛`}
            onChange={(e) => setText(e.target.value)}
            onPaste={(e) => {
              const t = e.clipboardData.getData('text');
              setTimeout(() => read(t));
            }}
          />
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button onClick={() => read()} disabled={!text.trim()}>
              Log result
            </button>
            {'clipboard' in navigator && (
              <button className="ghost" onClick={pasteClipboard}>
                Paste from clipboard
              </button>
            )}
            <button className="ghost" onClick={() => setManual(true)}>
              Log by hand
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="seg">
            <button className={won ? 'on' : ''} onClick={() => setWon(true)}>
              Solved
            </button>
            <button className={!won ? 'on' : ''} onClick={() => setWon(false)}>
              Missed
            </button>
          </div>
          <label className="field">
            Tries {game.maxTries ? `(out of ${game.maxTries})` : '(optional)'}
            <input type="number" min={1} max={game.maxTries ?? 999} value={tries} onChange={(e) => setTries(e.target.value)} />
          </label>
          <div className="row">
            <button
              onClick={() => {
                const n = tries ? Math.max(1, Math.min(Number(tries), game.maxTries ?? 999)) : null;
                save({ gameId, puzzle: null, won, tries: n, maxTries: game.maxTries, grid: null });
              }}
            >
              Log result
            </button>
            <button className="ghost" onClick={() => setManual(false)}>
              Paste instead
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
