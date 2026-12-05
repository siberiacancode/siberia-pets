import { useCallback, useEffect, useRef, useState } from 'react';

import { call, orca } from './orca';

export interface Pet {
  id: string;
  species: string;
}

const KEY = 'pets';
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

/** Reads the saved pets: Orca's plugin storage, or localStorage outside Orca (the preview page). */
async function load(): Promise<Pet[]> {
  if (orca?.host.has('storage.get')) {
    const stored = await call<{ value: unknown }>('storage.get', { key: KEY });
    return isPets(stored?.value) ? stored.value : [];
  }
  try {
    const local: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return isPets(local) ? local : [];
  } catch {
    return [];
  }
}

async function save(pets: Pet[]) {
  if (orca?.host.has('storage.set')) {
    await call('storage.set', { key: KEY, value: pets });
  } else {
    try {
      localStorage.setItem(KEY, JSON.stringify(pets));
    } catch {
      // Storage can be unavailable; the pets then last until the panel closes.
    }
  }
}

export function usePets() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [ready, setReady] = useState(false);
  const currentRef = useRef(pets);
  useEffect(() => {
    let live = true;
    void load().then((saved) => {
      if (!live) return;
      currentRef.current = saved;
      setPets(saved);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);
  const change = useCallback((next: (pets: Pet[]) => Pet[]) => {
    const value = next(currentRef.current);
    currentRef.current = value;
    setPets(value);
    void save(value);
  }, []);
  return {
    pets,
    ready,
    add: useCallback((species: string) => change((list) => [...list, newPet(species)]), [change]),
    remove: useCallback(
      (id: string) => change((list) => list.filter((p) => p.id !== id)),
      [change]
    ),
    clear: useCallback(() => change(() => []), [change])
  };
}
