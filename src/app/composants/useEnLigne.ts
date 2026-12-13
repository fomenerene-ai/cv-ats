import { useSyncExternalStore } from 'react';

function abonner(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

export function useEnLigne(): boolean {
  return useSyncExternalStore(abonner, () => navigator.onLine);
}
