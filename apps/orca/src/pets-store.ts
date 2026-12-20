import { useCallback, useEffect, useRef, useState } from 'react';

import { orca } from './orca';
import { Progress } from './progress';

export interface Pet {
  id: string;
  species: string;
}

/** Orca's own plugin storage, or localStorage outside Orca (the preview page). */
async function load(key: string): Promise<unknown> {
  if (!orca?.host.has('storage.get')) return JSON.parse(localStorage.getItem(key) ?? '[]');
  const stored = await orca.host.call<{ value: unknown }>('storage.get', { key });
  return stored.value;
}

async function save(key: string, value: unknown) {
  if (!orca?.host.has('storage.set')) localStorage.setItem(key, JSON.stringify(value));
  else await orca.host.call('storage.set', { key, value });
}

let counter = 0;
export const newPet = (species: string): Pet => ({ id: `${Date.now()}-${counter++}`, species });

const isPets = (value: unknown): value is Pet[] =>
  Array.isArray(value) &&
  value.every(
    (p: unknown) =>
      p !== null &&
      typeof p === 'object' &&
      'id' in p &&
      'species' in p &&
      typeof p.id === 'string' &&
      typeof p.species === 'string'
  );

export function usePets() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [ready, setReady] = useState(false);
  const [progress] = useState(() => new Progress(save));
  const currentRef = useRef(pets);
  useEffect(() => {
    let live = true;
    const start = async () => {
      const saved = (await load('pets')) ?? [];
      if (!live) return;
      if (isPets(saved)) {
        progress.open(saved);
        currentRef.current = saved;
        setPets(saved);
      }
      return load('petStats');
    };
    void start().then(
      (history) => {
        if (!live) return;
        progress.restore(history);
        setReady(true);
      },
      () => {
        // Keep playing in memory. An unreadable history must never be overwritten.
        if (live) setReady(true);
      }
    );
    const flush = () => void progress.flush();
    const onVisibility = () => {
      if (document.hidden) flush();
    };
    const timer = window.setInterval(flush, 10_000);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      live = false;
      window.clearInterval(timer);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, [progress]);
  const change = useCallback(
    (next: (pets: Pet[]) => Pet[]) => {
      const value = next(currentRef.current);
      currentRef.current = value;
      progress.change(value);
      setPets(value);
    },
    [progress]
  );
  return {
    pets,
    ready,
    progress,
    add: useCallback((species: string) => change((list) => [...list, newPet(species)]), [change]),
    remove: useCallback(
      (id: string) => change((list) => list.filter((p) => p.id !== id)),
      [change]
    ),
    clear: useCallback(() => change(() => []), [change])
  };
}
