import { useSyncExternalStore } from 'react';
import { createStore } from './store.ts';

export const store = createStore(window.localStorage);

export function useStore() {
  useSyncExternalStore(store.subscribe, store.getState);
  return store;
}
