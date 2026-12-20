import type { DashboardState } from '@siberia-pets/pet-card/dashboard';

import { STATS_REFRESH_MS } from '@siberia-pets/core';
import { Dashboard } from '@siberia-pets/pet-card/dashboard';
import { X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { Progress } from './progress';

import { byId, scenes } from './assets';

interface Props {
  initialState: DashboardState;
  mode: 'dark' | 'light';
  progress: Progress;
  scene: string;
  onAdd: () => void;
  onClose: () => void;
}

export const Statistics = ({ initialState, mode, progress, scene, onAdd, onClose }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [snapshot, setSnapshot] = useState(() => progress.statistics());

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (!snapshot.stats.length) return;
    const refresh = () => {
      if (!document.hidden) setSnapshot(progress.statistics());
    };
    const timer = window.setInterval(refresh, STATS_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [progress, snapshot.stats.length]);

  return (
    <dialog
      ref={dialogRef}
      aria-label='Pet statistics'
      className='statistics-dialog'
      onCancel={onClose}
    >
      <div className='toolbar'>
        <span className='title'>Pet statistics</span>
        <button
          aria-label='Close statistics'
          className='icon-button'
          title='Close statistics'
          type='button'
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>
      <div className='statistics-content scroll'>
        <Dashboard
          byId={byId}
          data={{ ...snapshot, scene, sceneTheme: mode }}
          host='orca'
          initialState={initialState}
          scenes={scenes}
          onAdd={onAdd}
        />
      </div>
    </dialog>
  );
};
