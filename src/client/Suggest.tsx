import { useState } from 'react';
import { api } from './api.ts';
import { Icon } from './look.tsx';
import { useStore } from './useStore.ts';

export function Suggest({ onBack }: { onBack: () => void }) {
  const store = useStore();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<null | { duplicate: boolean; name: string }>(null);

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await api.submit({ guestId: store.guestId(), name, url, note });
      setSent({ duplicate: r.duplicate, name: name.trim() });
      setName('');
      setUrl('');
      setNote('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page narrow">
      <button className="link muted back" onClick={onBack}>
        <Icon name="up" size={14} /> Back to My Dailies
      </button>
      <h1>Suggest a daily</h1>
      <p className="muted sub">Know a daily game we're missing? Send it in. We check every one, and the ones that work get added to the library for everyone.</p>

      {sent ? (
        <div className="card-box thanks">
          <span className="disc ok">
            <Icon name="check" size={22} />
          </span>
          <div>
            <b>Thanks, {sent.name} is in the queue.</b>
            <p className="muted small">{sent.duplicate ? 'Someone else suggested it too, so it moves up the list.' : "We'll take a look and add it if it plays well here."}</p>
          </div>
          <button className="ghost small" onClick={() => setSent(null)}>
            Suggest another
          </button>
        </div>
      ) : (
        <form
          className="card-box form"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="field">
            Game name
            <input value={name} maxLength={60} placeholder="e.g. Bandle" onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            Link
            <input value={url} maxLength={300} inputMode="url" placeholder="https://…" onChange={(e) => setUrl(e.target.value)} />
          </label>
          <label className="field">
            <span>
              Anything we should know? <span className="optional">Optional</span>
            </span>
            <textarea rows={3} maxLength={500} value={note} placeholder="What it's about, why you like it" onChange={(e) => setNote(e.target.value)} />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button type="submit" disabled={busy || !name.trim() || !url.trim()}>
              {busy ? 'Sending…' : 'Send suggestion'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
