import { useCallback, useEffect, useState } from 'react';
import { gameById } from '../shared/catalog.ts';
import { api, type Post } from './api.ts';
import { Modal } from './Modal.tsx';
import { threadKey } from './store.ts';
import { useStore } from './useStore.ts';
import type { Result } from './types.ts';

function ResultChip({ r }: { r: Result }) {
  return (
    <div className="result-chip">
      <span className={`pill ${r.won ? 'win' : 'loss'}`}>{r.won ? `Solved${r.tries ? ` · ${r.tries}${r.maxTries ? '/' + r.maxTries : ''}` : ''}` : 'Missed'}</span>
      {r.grid && <pre className="grid">{r.grid}</pre>}
    </div>
  );
}

function ago(t: number) {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

export function Thread({ gameId, day, onClose, onLog }: { gameId: string; day: string; onClose: () => void; onLog: () => void }) {
  const store = useStore();
  const game = gameById(gameId)!;
  const { displayName } = store.getState();
  const mine = store.resultFor(gameId, day);
  const key = threadKey({ day });
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [name, setName] = useState(displayName);
  const [body, setBody] = useState('');
  const [attach, setAttach] = useState(true);
  const [replyTo, setReplyTo] = useState<Post | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState<Set<number>>(new Set());

  const load = useCallback(() => {
    api
      .thread(gameId, key, store.guestId())
      .then((r) => {
        setPosts(r.posts);
        setLoadError('');
      })
      .catch(() => setLoadError("Couldn't load the discussion. Check your connection."));
  }, [gameId, key]);
  useEffect(load, [load]);

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      if (!name.trim()) throw new Error('Pick a name first.');
      store.setDisplayName(name);
      const result = attach && mine && !replyTo ? { won: mine.won, tries: mine.tries, maxTries: mine.maxTries, grid: mine.grid } : null;
      await api.post(gameId, key, { guestId: store.guestId(), name: name.trim(), body, result, parentId: replyTo?.id ?? null });
      setBody('');
      setReplyTo(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const top = (posts ?? []).filter((p) => p.parentId == null);
  const replies = (id: number) => (posts ?? []).filter((p) => p.parentId === id).reverse();
  const hidden = !mine;
  const dayLabel = day === store.today() ? 'today' : day;

  const PostView = ({ p, reply }: { p: Post; reply?: boolean }) => (
    <div className={reply ? 'post reply' : 'post'}>
      <div className="post-head">
        <b>{p.name}</b>
        {p.mine && <span className="muted small">you</span>}
        <span className="muted small">{ago(p.createdAt)}</span>
      </div>
      {p.result && <ResultChip r={p.result} />}
      {p.body && <p className="post-body">{p.body}</p>}
      <div className="post-actions">
        <button
          className={`link ${p.liked ? 'liked' : ''}`}
          onClick={() =>
            api
              .like(p.id, store.guestId())
              .then(load)
              .catch(() => {})
          }
        >
          {p.liked ? '♥' : '♡'} {p.likes || ''}
        </button>
        {!reply && (
          <button className="link" onClick={() => setReplyTo(p)}>
            Reply
          </button>
        )}
        {!p.mine && (
          <button
            className="link muted"
            disabled={reported.has(p.id)}
            onClick={() =>
              api
                .report(p.id, store.guestId())
                .then(() => setReported(new Set(reported).add(p.id)))
                .catch(() => {})
            }
          >
            {reported.has(p.id) ? 'Reported' : 'Report'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal side title={`${game.name} · ${dayLabel}`} onClose={onClose}>
      <div className="thread">
        {loadError && <p className="error">{loadError}</p>}
        {posts === null && !loadError && <p className="muted">Loading…</p>}
        {posts && top.length === 0 && <p className="muted">No one has posted yet. Be the first.</p>}
        <div className={hidden && top.length ? 'posts blurred' : 'posts'}>
          {top.map((p) => (
            <div key={p.id}>
              <PostView p={p} />
              {replies(p.id).map((r) => (
                <PostView key={r.id} p={r} reply />
              ))}
            </div>
          ))}
        </div>
        {hidden && top.length > 0 && (
          <div className="spoiler-gate">
            <p>Posts are hidden until you log your result, so nothing gets spoiled.</p>
            <button onClick={onLog}>Log your result to reveal</button>
          </div>
        )}
      </div>
      {!hidden || top.length === 0 ? (
        <div className="composer">
          {replyTo && (
            <div className="muted small">
              Replying to {replyTo.name}{' '}
              <button className="link" onClick={() => setReplyTo(null)}>
                cancel
              </button>
            </div>
          )}
          {!displayName && <input placeholder="Your name" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />}
          <textarea rows={3} maxLength={1000} placeholder={replyTo ? 'Write a reply…' : 'How did it go?'} value={body} onChange={(e) => setBody(e.target.value)} />
          {mine && !replyTo && (
            <label className="check">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} /> Attach my result ({mine.won ? `solved${mine.tries ? ' in ' + mine.tries : ''}` : 'missed'})
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <button onClick={send} disabled={busy || (!body.trim() && !(attach && mine && !replyTo))}>
            {busy ? 'Posting…' : 'Post'}
          </button>
        </div>
      ) : null}
    </Modal>
  );
}
