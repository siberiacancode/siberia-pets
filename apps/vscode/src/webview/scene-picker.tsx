import type { Scene, SceneLayers } from '@siberia-pets/core';

import { sceneThumbnail } from '@siberia-pets/core';

import type { Settings } from '../protocol';

interface ScenePickerProps {
  mode: 'dark' | 'light';
  scenes: readonly Scene[];
  theme: Settings['sceneTheme'];
  value: string;
  onSelect: (id: string) => void;
  onThemeChange: (theme: Settings['sceneTheme']) => void;
}

const THEMES = [
  { id: 'auto', label: 'Auto', icon: 'M2 3h16v11H2zM10 14v3M6 17h8' },
  {
    id: 'light',
    label: 'Light',
    icon: 'M14 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M10 1v2m0 14v2M1 10h2m14 0h2M4 4l1 1m10 10 1 1M4 16l1-1M15 5l1-1'
  },
  { id: 'dark', label: 'Dark', icon: 'M17.5 12A8 8 0 0 1 8 2.5a8 8 0 1 0 9.5 9.5Z' }
] as const;

// Lay out a single panorama and scale all its layers together as the editor resizes.
const PREVIEW_WIDTH = 900;
const PREVIEW_HEIGHT = 360;
const Preview = ({ layers }: { layers: SceneLayers | null }) => (
  <span
    aria-hidden='true'
    className='scene-preview'
    style={{ aspectRatio: PREVIEW_WIDTH / PREVIEW_HEIGHT }}
  >
    {layers ? (
      sceneThumbnail(layers, PREVIEW_WIDTH, PREVIEW_HEIGHT).map((layer) =>
        layer.geometry.drawTiles.map((tile) => (
          <img
            key={`${layer.uri}-${tile.left}`}
            style={{
              left: `${(tile.left / PREVIEW_WIDTH) * 100}%`,
              width: `${(tile.width / PREVIEW_WIDTH) * 100}%`,
              transform: layer.mirror && tile.odd ? 'scaleX(-1)' : undefined
            }}
            alt=''
            draggable={false}
            src={layer.uri}
          />
        ))
      )
    ) : (
      <svg height='28' viewBox='0 0 20 20' width='28'>
        <circle cx='10' cy='10' r='8' />
        <path d='M4.4 4.4l11.2 11.2' />
      </svg>
    )}
  </span>
);

export const ScenePicker = ({
  mode,
  scenes,
  theme,
  value,
  onSelect,
  onThemeChange
}: ScenePickerProps) => {
  const current =
    scenes.find((scene) => scene.id === value) ?? scenes.find((scene) => scene.id === 'none');
  const lighting = theme === 'auto' ? mode : theme;
  return (
    <main className='scenes-page'>
      <header>
        <h1>Choose scene</h1>
        <div aria-label='Scene theme' className='scene-theme' role='group'>
          {THEMES.map((option) => (
            <label
              key={option.id}
              title={option.id === 'auto' ? 'Follow VS Code theme' : option.label}
            >
              <input
                checked={theme === option.id}
                name='theme'
                type='radio'
                value={option.id}
                onChange={() => onThemeChange(option.id)}
              />
              <svg aria-hidden='true' height='16' viewBox='0 0 20 20' width='16'>
                <path d={option.icon} />
              </svg>
              {option.label}
            </label>
          ))}
        </div>
      </header>
      <div className='scene-grid'>
        {scenes.map((scene) => {
          const active = scene.id === current?.id;
          return (
            <button
              key={scene.id}
              aria-pressed={active}
              type='button'
              onClick={() => {
                if (!active) onSelect(scene.id);
              }}
            >
              <Preview layers={scene[lighting]} />
              <span className='scene-name'>
                {scene.name}
                {active && (
                  <svg aria-hidden='true' height='18' viewBox='0 0 20 20' width='18'>
                    <path d='M5 10l3.5 3.5L15 7' />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
};
