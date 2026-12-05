import { createCatalog, createScenes } from '@siberia-pets/core';
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { FromView, Pet, Settings, ToView } from '../protocol';

import { Scene } from './scene';

declare function acquireVsCodeApi(): { postMessage: (message: FromView) => void };
const vscode = acquireVsCodeApi();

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
  const [mode, setMode] = useState(themeMode);
  const [reduced, setReduced] = useState(query.matches);
  const [available, setAvailable] = useState(window.innerHeight);

  useEffect(() => {
    const receive = (event: MessageEvent<ToView>) => {
      const message = event.data;
      if (message.type === 'state')
        setState({ settings: message.settings, pets: message.pets, assets: message.assets });
      if (message.type === 'throwBall') setThrows((n) => n + 1);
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
  }, []);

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
        reduced={reduced}
        settings={state.settings}
        throws={throws}
      />
      {state.pets.length === 0 && (
        <p className='empty'>
          <span>Add a pet with + above</span>
        </p>
      )}
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <View />
  </StrictMode>
);
