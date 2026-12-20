import type { Scene } from '@siberia-pets/core';

import { sceneThumbnail } from '@siberia-pets/core';
import { useLayoutEffect, useRef } from 'react';

import { Layer } from './scene';

interface ScenePickerProps {
  mode: 'dark' | 'light';
  scenes: readonly Scene[];
  value: string;
  onClose: () => void;
  onSelect: (id: string) => void;
}

const preview = { width: 80, height: 36 };

export const ScenePicker = ({ mode, scenes, value, onClose, onSelect }: ScenePickerProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    dialogRef.current?.showModal();
    selectedRef.current?.focus();
    selectedRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  const current = scenes.find((scene) => scene.id === value) ?? scenes[0];
  return (
    <dialog
      ref={dialogRef}
      aria-label='Choose scene'
      className='scene-picker'
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onClose={onClose}
    >
      <header>
        Choose scene
        <button aria-label='Close' type='button' onClick={onClose}>
          ×
        </button>
      </header>
      <div className='scene-options'>
        {scenes.map((scene) => {
          const layers = scene[mode];
          const active = scene.id === current.id;
          return (
            <button
              key={scene.id}
              ref={active ? selectedRef : undefined}
              aria-pressed={active}
              type='button'
              onClick={() => {
                if (!active) onSelect(scene.id);
                onClose();
              }}
            >
              <div aria-hidden='true' className='scene-swatch' style={preview}>
                {layers &&
                  sceneThumbnail(layers, preview.width, preview.height).map((layer) => (
                    <Layer
                      key={layer.uri}
                      geometry={layer.geometry}
                      mirror={layer.mirror}
                      src={layer.uri}
                    />
                  ))}
              </div>
              <span>{scene.name}</span>
              {active && <span aria-hidden='true'>✓</span>}
            </button>
          );
        })}
      </div>
    </dialog>
  );
};
