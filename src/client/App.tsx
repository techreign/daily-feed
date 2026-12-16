import { useEffect, useState } from 'react';
import { Feed } from './Feed.tsx';
import { MyDailies } from './MyDailies.tsx';
import { Tracker } from './Tracker.tsx';
import { Thread } from './Thread.tsx';
import { ResultPrompt } from './ResultPrompt.tsx';
import { useInstall } from './useInstall.ts';

export type Tab = 'feed' | 'mine' | 'tracker';
export type Open = { kind: 'thread'; gameId: string; day: string } | { kind: 'log'; gameId: string } | null;

export function App() {
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) as Tab) || 'feed');
  const [open, setOpen] = useState<Open>(null);
  const install = useInstall();
  useEffect(() => void history.replaceState(null, '', '#' + tab), [tab]);

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden>
            <i style={{ background: 'var(--red)' }} />
            <i style={{ background: 'var(--yellow)' }} />
            <i style={{ background: 'var(--green)' }} />
          </span>
          Daily Feed
        </div>
        <nav className="tabs">
          {(['feed', 'mine', 'tracker'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'feed' ? 'Feed' : t === 'mine' ? 'My Dailies' : 'Tracker'}
            </button>
          ))}
        </nav>
        {install && (
          <button className="ghost small" onClick={install}>
            Install app
          </button>
        )}
      </header>
      <main>
        {tab === 'feed' && <Feed onOpen={setOpen} />}
        {tab === 'mine' && <MyDailies onPlay={() => setTab('feed')} />}
        {tab === 'tracker' && <Tracker onOpen={setOpen} />}
      </main>
      {open?.kind === 'thread' && <Thread gameId={open.gameId} day={open.day} onClose={() => setOpen(null)} onLog={() => setOpen({ kind: 'log', gameId: open.gameId })} />}
      {open?.kind === 'log' && (
        <ResultPrompt gameId={open.gameId} onClose={() => setOpen(null)} onDiscuss={(day) => setOpen({ kind: 'thread', gameId: open.gameId, day })} />
      )}
    </div>
  );
}
