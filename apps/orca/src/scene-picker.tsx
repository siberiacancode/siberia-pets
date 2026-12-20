import { sceneThumbnail } from '@siberia-pets/core';
import { Check, Image, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

import { scenes } from './assets';
import { Layer } from './scene';

interface ScenePickerProps {
  mode: 'dark' | 'light';
  value: string;
  onSelect: (id: string) => Promise<boolean>;
}

const preview = { width: 80, height: 36 };

export const ScenePicker = ({ mode, value, onSelect }: ScenePickerProps) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    selectedRef.current?.focus();
    selectedRef.current?.scrollIntoView({ block: 'center' });
  }, [open]);

  const choose = async (id: string) => {
    if (id !== value) {
      setSaving(true);
      const saved = await onSelect(id);
      setSaving(false);
      if (!saved) {
        setError(true);
        return;
      }
    }
    popoverRef.current?.hidePopover();
  };

  return (
    <>
      <button
        aria-label='Choose scene'
        className='icon-button'
        popoverTarget='scene-picker'
        title='Choose scene'
        type='button'
      >
        <Image aria-hidden size={16} />
      </button>
      <div
        ref={popoverRef}
        aria-label='Choose scene'
        className='scene-picker'
        id='scene-picker'
        popover='auto'
        role='dialog'
        onToggle={(event) => {
          setOpen(event.newState === 'open');
          setError(false);
        }}
      >
        <header className='toolbar'>
          <span className='title'>Choose scene</span>
          <button
            aria-label='Close'
            className='icon-button small'
            popoverTarget='scene-picker'
            popoverTargetAction='hide'
            type='button'
          >
            <X aria-hidden size={14} />
          </button>
        </header>
        {error && <p role='alert'>Could not save the scene. Please try again.</p>}
        <div className='scroll scene-options'>
          {open &&
            scenes.map((scene) => {
              const layers = scene[mode];
              const active = scene.id === value;
              return (
                <button
                  key={scene.id}
                  ref={active ? selectedRef : undefined}
                  aria-pressed={active}
                  className='item'
                  disabled={saving}
                  type='button'
                  onClick={() => void choose(scene.id)}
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
                  {active && <Check aria-hidden size={15} />}
                </button>
              );
            })}
        </div>
      </div>
    </>
  );
};
