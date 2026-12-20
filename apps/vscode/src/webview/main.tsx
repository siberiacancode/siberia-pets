import type { PetStats } from '@siberia-pets/core';

import { createCatalog, createScenes, STATS_REFRESH_MS } from '@siberia-pets/core';
import { usePetProgress } from '@siberia-pets/pet-card';
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { FromView, Pet, Settings, ToView } from '../protocol';

import { Scene } from './scene';
import { ScenePicker } from './scene-picker';

import './styles.css';

declare function acquireVsCodeApi(): { postMessage: (message: FromView) => void };
const vscode = acquireVsCodeApi();

let savedStats: PetStats[] = [];
let currentScene: string | undefined;
const pat = (id: string) => vscode.postMessage({ type: 'pat', id });
const progressStorage = {
  load: () => savedStats,
  save: (stats: PetStats[]) => vscode.postMessage({ type: 'saveStats', scene: currentScene, stats })
};

export type Assets = ReturnType<typeof makeAssets>;
const makeAssets = (base: string) => ({
  ...createCatalog((path) => base + path),
  scenes: createScenes((path) => base + path)
});

/** VS Code marks its theme on <body>: vscode-light, vscode-dark, vscode-high-contrast(-light). */
const themeMode = (): 'dark' | 'light' =>
  /vscode-(?:light|high-contrast-light)/.test(document.body.className) ? 'light' : 'dark';

const query = matchMedia('(prefers-reduced-motion: reduce)');

const View = () => {
  const [state, setState] = useState<{ settings: Settings; pets: Pet[]; assets: string } | null>(
    null
  );
  const [throws, setThrows] = useState(0);
  const [choosingScene, setChoosingScene] = useState(false);
  const [watchStats, setWatchStats] = useState(false);
  const progress = usePetProgress(state?.pets ?? [], progressStorage, state !== null);
  const [mode, setMode] = useState(themeMode);
  const [reduced, setReduced] = useState(query.matches);
  const [available, setAvailable] = useState(window.innerHeight);

  useEffect(() => {
    const receive = (event: MessageEvent<ToView>) => {
      const message = event.data;
      if (message.type === 'state') {
        // Attribute time since the last checkpoint to the previous background.
        if (currentScene && currentScene !== message.settings.scene)
          progressStorage.save(progress.snapshot());
        currentScene = message.settings.scene;
        savedStats = message.stats;
        progress.merge(message.stats);
        setState({ settings: message.settings, pets: message.pets, assets: message.assets });
      }
      if (message.type === 'resume') vscode.postMessage({ type: 'ready' });
      if (message.type === 'throwBall') setThrows((n) => n + 1);
      if (message.type === 'chooseScene') setChoosingScene(true);
      if (message.type === 'watchStats') setWatchStats(message.enabled);
      if (message.type === 'snapshotStats') {
        vscode.postMessage({
          type: 'snapshotStats',
          request: message.request,
          scene: currentScene,
          stats: progress.snapshot()
        });
      }
    };
    window.addEventListener('message', receive);
    vscode.postMessage({ type: 'ready' });
    const theme = new MutationObserver(() => setMode(themeMode()));
    theme.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const motion = () => setReduced(query.matches);
    query.addEventListener('change', motion);
    const resize = () => setAvailable(window.innerHeight);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('message', receive);
      theme.disconnect();
      query.removeEventListener('change', motion);
      window.removeEventListener('resize', resize);
    };
  }, [progress]);

  // The scene owns the clock. Opening a statistics tab must never run another simulation.
  useEffect(() => {
    if (!watchStats || !state?.pets.length) return;
    const report = () => {
      if (!document.hidden)
        vscode.postMessage({ type: 'liveStats', scene: currentScene, stats: progress.snapshot() });
    };
    report();
    const timer = window.setInterval(report, STATS_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [watchStats, progress, state?.pets]);

  const assetBase = state?.assets;
  const assets = useMemo(
    () => (assetBase === undefined ? null : makeAssets(assetBase)),
    [assetBase]
  );
  if (!state || !assets) return null;
  const sceneMode = state.settings.sceneTheme === 'auto' ? mode : state.settings.sceneTheme;
  return (
    <main className='view'>
      <Scene
        assets={assets}
        available={available}
        mode={sceneMode}
        pets={state.pets}
        progress={progress}
        reduced={reduced}
        settings={state.settings}
        throws={throws}
        onPat={pat}
      />
      {state.pets.length === 0 && (
        <p className='empty'>
          <span>Add a pet with + above</span>
        </p>
      )}
      {choosingScene && (
        <ScenePicker
          mode={sceneMode}
          scenes={assets.scenes}
          value={state.settings.scene}
          onClose={() => setChoosingScene(false)}
          onSelect={(scene) => vscode.postMessage({ type: 'selectScene', scene })}
        />
      )}
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <View />
  </StrictMode>
);
