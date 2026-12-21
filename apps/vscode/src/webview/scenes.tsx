import { createScenes } from '@siberia-pets/core';
import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { FromScenes, ToScenes } from '../protocol';

import { ScenePicker } from './scene-picker';
import { useThemeMode } from './use-theme-mode';

import './scenes.css';

declare function acquireVsCodeApi(): { postMessage: (message: FromScenes) => void };
const vscode = acquireVsCodeApi();

const Scenes = () => {
  const [data, setData] = useState<ToScenes>();
  const mode = useThemeMode();
  useEffect(() => {
    const receive = (event: MessageEvent<ToScenes | undefined>) => {
      if (event.data?.type === 'scenes') setData(event.data);
    };
    window.addEventListener('message', receive);
    vscode.postMessage({ type: 'ready' });
    return () => window.removeEventListener('message', receive);
  }, []);

  const base = data?.assets;
  const scenes = useMemo(() => {
    if (!base) return [];
    // Show the artwork first, with the option to remove the background at the end.
    return [...createScenes((path) => base + path)].sort(
      (a, b) => Number(a.id === 'none') - Number(b.id === 'none')
    );
  }, [base]);

  return data ? (
    <ScenePicker
      mode={mode}
      scenes={scenes}
      theme={data.sceneTheme}
      value={data.scene}
      onSelect={(scene) => vscode.postMessage({ type: 'selectScene', scene })}
      onThemeChange={(sceneTheme) => vscode.postMessage({ type: 'selectTheme', sceneTheme })}
    />
  ) : null;
};

createRoot(document.getElementById('root')!).render(<Scenes />);
