import { useEffect, useState } from 'react';

type PromptEvent = Event & { prompt: () => Promise<void> };

/** Returns a function that shows the browser's install prompt, when the browser offers one. */
export function useInstall(): (() => void) | null {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    const done = () => setEvt(null);
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', on);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  return evt ? () => void evt.prompt().then(() => setEvt(null)) : null;
}
