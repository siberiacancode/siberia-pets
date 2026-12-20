import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { FromStatistics, ToStatistics } from '../protocol';
import type { DashboardState } from './dashboard';

import { Dashboard } from './dashboard';

import './statistics.css';

declare function acquireVsCodeApi(): {
  postMessage: (message: FromStatistics) => void;
  getState: () => DashboardState | undefined;
  setState: (state: DashboardState) => void;
};
const vscode = acquireVsCodeApi();
const initialState = vscode.getState();
const addPet = () => vscode.postMessage({ type: 'addPet' });

const Statistics = () => {
  const [data, setData] = useState<ToStatistics>();
  useEffect(() => {
    const receive = (event: MessageEvent<ToStatistics | undefined>) => {
      if (event.data?.type === 'stats') setData(event.data);
    };
    window.addEventListener('message', receive);
    vscode.postMessage({ type: 'ready' });
    return () => window.removeEventListener('message', receive);
  }, []);
  return data ? (
    <Dashboard
      data={data}
      initialState={initialState}
      onAdd={addPet}
      onNavigate={vscode.setState}
    />
  ) : null;
};

createRoot(document.getElementById('root')!).render(<Statistics />);
