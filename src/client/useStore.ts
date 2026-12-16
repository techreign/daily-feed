import { useSyncExternalStore } from 'react';
import { demoState, isDemo, memoryStorage } from './demo.ts';
import { createStore } from './store.ts';

// "?demo" shows made-up history held in memory; real visits use the browser's saved data.
export const store = createStore(isDemo() ? memoryStorage(demoState(new Date())) : window.localStorage);

export function useStore() {
  useSyncExternalStore(store.subscribe, store.getState);
  return store;
}
