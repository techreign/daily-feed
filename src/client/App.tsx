import { useEffect, useState } from 'react';
import { Feed } from './Feed.tsx';
import { MyDailies } from './MyDailies.tsx';
import { Tracker } from './Tracker.tsx';
import { Suggest } from './Suggest.tsx';
import { Thread } from './Thread.tsx';
import { ResultPrompt } from './ResultPrompt.tsx';
import { useInstall } from './useInstall.ts';
import { isDemo } from './demo.ts';
import { Icon } from './look.tsx';

export type Tab = 'feed' | 'mine' | 'tracker' | 'suggest';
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
            <i />
            <i />
            <i />
          </span>
          <span>Daily Feed</span>
          {isDemo() && <span className="demo-tag" title="Made-up results, nothing is saved">Demo</span>}
        </div>
        <nav className="tabs">
          {(['feed', 'mine', 'tracker'] as Tab[]).map((t) => (
            <button key={t} className={tab === t || (t === 'mine' && tab === 'suggest') ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'feed' ? 'Feed' : t === 'mine' ? 'My Dailies' : 'Tracker'}
            </button>
          ))}
        </nav>
        <div className="top-end">
          {install && (
            <button className="ghost small" onClick={install}>
              <Icon name="download" size={16} /> Install app
            </button>
          )}
        </div>
      </header>
      <main>
        {tab === 'feed' && <Feed onOpen={setOpen} />}
        {tab === 'mine' && <MyDailies onPlay={() => setTab('feed')} onSuggest={() => setTab('suggest')} />}
        {tab === 'suggest' && <Suggest onBack={() => setTab('mine')} />}
        {tab === 'tracker' && <Tracker onOpen={setOpen} />}
      </main>
      {open?.kind === 'thread' && <Thread gameId={open.gameId} day={open.day} onClose={() => setOpen(null)} onLog={() => setOpen({ kind: 'log', gameId: open.gameId })} />}
      {open?.kind === 'log' && (
        <ResultPrompt gameId={open.gameId} onClose={() => setOpen(null)} onDiscuss={(day) => setOpen({ kind: 'thread', gameId: open.gameId, day })} />
      )}
    </div>
  );
}
