import { useSyncExternalStore } from 'react';

export function useMediaQuery(requete: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(requete);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(requete).matches,
  );
}
