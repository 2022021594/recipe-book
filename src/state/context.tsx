import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import { getTranslator, resolveLanguage } from '@/i18n';

import type { Store } from './store';

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ store, children }: { store: Store; children: ReactNode }) {
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider가 없습니다');
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const language = resolveLanguage(state.language);
  return { store, state, language, t: getTranslator(language) };
}
