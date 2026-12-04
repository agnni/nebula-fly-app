'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export function useBrowserReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
