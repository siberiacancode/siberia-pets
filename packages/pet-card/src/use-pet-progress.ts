import type { PetStats } from '@siberia-pets/core';

import { PetProgress } from '@siberia-pets/core';
import { useEffect, useRef, useState } from 'react';

interface ProgressStorage {
  load: () => unknown;
  save: (stats: PetStats[]) => Promise<void> | void;
}

/** Each host supplies one stable storage adapter. Keep the animation loop outside React. */
export function usePetProgress(
  pets: readonly Pick<PetStats, 'id' | 'species'>[],
  storage: ProgressStorage,
  ready: boolean
) {
  const [progress] = useState(() => new PetProgress());
  const loadedRef = useRef(false);
  const flushRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!ready) return;
    progress.sync(pets);
    flushRef.current();
  }, [pets, progress, ready]);

  useEffect(() => {
    if (!ready) return;
    let disposed = false;
    let saving = false;
    let pending = false;
    let previous = '';
    const save = async () => {
      if (!loadedRef.current) return;
      if (saving) {
        pending = true;
        return;
      }
      const snapshot = progress.snapshot();
      const serialized = JSON.stringify(snapshot);
      if (serialized === previous) return;
      saving = true;
      try {
        await storage.save(snapshot);
        previous = serialized;
      } catch {
        // A host can temporarily disable storage. Retry with the next snapshot.
      } finally {
        saving = false;
        if (pending) {
          pending = false;
          void save();
        }
      }
    };
    flushRef.current = save;
    const start = async () => {
      if (!loadedRef.current) {
        try {
          const saved = await storage.load();
          if (disposed) return;
          progress.restore(saved);
          loadedRef.current = true;
        } catch {
          // Keep tracking in memory. Never overwrite an unreadable history.
          return;
        }
      }
      void save();
    };
    void start();
    const onVisibility = () => {
      if (document.hidden) void save();
    };
    const timer = window.setInterval(save, 10_000);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      flushRef.current = () => {};
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
      void save();
    };
  }, [progress, ready, storage]);
  return progress;
}
