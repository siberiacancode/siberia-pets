import { useEffect, useRef, useState } from 'react';

import manifest from '../orca-plugin.json';
import { call, orca } from './orca';

/** Settings Orca shows under the plugin in Settings → Plugins; declared in orca-plugin.json. */
export interface Settings {
  maxPets: number;
  movementSpeed: 'fast' | 'normal' | 'slow';
  petOnClick: boolean;
  petSize: 'large' | 'medium' | 'nano' | 'small';
  randomSpawnAnimals: boolean;
  randomSpawnAnime: boolean;
  randomSpawnPokemon: boolean;
  scene: string;
  sceneHeight: 'compact' | 'normal' | 'tall';
  sceneTheme: 'auto' | 'dark' | 'light';
  shinyProbability: number;
  throwBall: boolean;
  throwPets: boolean;
}

interface Declared {
  default?: unknown;
  enum?: readonly unknown[];
  key: string;
  maximum?: number;
  minimum?: number;
  type: string;
}
const declared = manifest.contributes.settings as readonly Declared[];

export const defaults = Object.fromEntries(
  declared.map((s) => [s.key, s.default])
) as unknown as Settings;

/** Keeps only values the manifest allows, so a stale or hand-edited value falls back to its default. */
export function normalize(values: Record<string, unknown> | null | undefined): Settings {
  const out: Record<string, unknown> = { ...defaults };
  for (const s of declared) {
    const v = values?.[s.key];
    if (v === undefined || v === null) continue;
    if (
      s.type === 'boolean'
        ? typeof v !== 'boolean'
        : s.type === 'string'
          ? typeof v !== 'string'
          : typeof v !== 'number'
    )
      continue;
    if (s.enum && !s.enum.includes(v)) continue;
    if (
      typeof v === 'number' &&
      ((s.minimum != null && v < s.minimum) || (s.maximum != null && v > s.maximum))
    )
      continue;
    out[s.key] = v;
  }
  return out as unknown as Settings;
}

const POLL_MS = 3000;

/**
 * Orca has no event for setting changes, so the panel reads them when it opens, every couple of
 * seconds while it is visible, and whenever it gets focus back.
 */
export function useSettings() {
  const [settings, setSettings] = useState(defaults);
  const revisionRef = useRef(0);
  useEffect(() => {
    let live = true;
    const read = async () => {
      if (document.visibilityState === 'hidden') return;
      const request = ++revisionRef.current;
      const result = await call<{ settings: Record<string, unknown> }>('settings.get');
      if (!live || !result || request !== revisionRef.current) return;
      const next = normalize(result.settings);
      setSettings((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    };
    void read();
    const timer = setInterval(() => void read(), POLL_MS);
    const wake = () => void read();
    window.addEventListener('focus', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener('focus', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);

  const chooseScene = async (scene: string) => {
    if (orca) {
      const result = await call<{ ok: boolean }>('settings.set', { key: 'scene', value: scene });
      if (!result?.ok) return false;
    }
    // Discard any older poll that is still in flight when the host confirms the change.
    revisionRef.current++;
    setSettings((current) => ({ ...current, scene }));
    return true;
  };
  return { settings, chooseScene };
}
