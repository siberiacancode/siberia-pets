import type { DashboardState } from '@siberia-pets/pet-card/dashboard';

import { ChartColumn, ChevronDown, ChevronRight, Shuffle, Trash2, X } from 'lucide-react';
import { useState } from 'react';

import { byId, catalog } from './assets';
import { Catalog } from './catalog';
import { usePets } from './pets-store';
import { Scene } from './scene';
import { ScenePicker } from './scene-picker';
import { useSettings } from './settings';
import { Statistics } from './statistics';
import { useColorScheme, useReducedMotion } from './theme';

declare const __PETS_VERSION__: string;

const Section = ({
  title,
  count,
  open,
  onToggle,
  children
}: {
  title: string;
  count?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) => {
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <section className='section'>
      <button aria-expanded={open} className='heading' type='button' onClick={onToggle}>
        <Chevron aria-hidden size={14} />
        <span>{title}</span>
        {count && <span className='count'>{count}</span>}
      </button>
      {open && children}
    </section>
  );
};

export const Panel = () => {
  const { settings, chooseScene } = useSettings();
  const { pets, ready, progress, add, remove, clear } = usePets();
  const [page, setPage] = useState<DashboardState | null>(null);
  const scheme = useColorScheme();
  const reduced = useReducedMotion();
  const [showPets, setShowPets] = useState(true);
  const [showCatalog, setShowCatalog] = useState(true);
  const mode = settings.sceneTheme === 'auto' ? scheme : settings.sceneTheme;
  const full = pets.length >= settings.maxPets;

  const spawnPacks = [
    ...(settings.randomSpawnAnimals ? ['animals'] : []),
    ...(settings.randomSpawnPokemon ? ['pokemon'] : []),
    ...(settings.randomSpawnAnime ? ['anime'] : [])
  ];

  const random = () => {
    if (!ready || full) return;
    const candidates = catalog.filter((s) => spawnPacks.includes(s.pack) && s.variant !== 'shiny');
    if (candidates.length === 0) return;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const shiny =
      chosen.pack === 'pokemon' && Math.random() < settings.shinyProbability
        ? byId.get(chosen.id.replace(/:[^:]+$/, ':shiny'))
        : undefined;
    add((shiny ?? chosen).id);
  };

  return (
    <>
      <main className='panel'>
        <header className='toolbar'>
          <span className='title'>Pets</span>
          <div className='actions'>
            <ScenePicker mode={mode} value={settings.scene} onSelect={chooseScene} />
            <button
              aria-label='Random pet'
              className='icon-button'
              disabled={!ready || spawnPacks.length === 0 || full}
              title='Random pet'
              type='button'
              onClick={random}
            >
              <Shuffle size={16} />
            </button>
            <button
              aria-haspopup='dialog'
              aria-label='Pet statistics'
              className='icon-button'
              disabled={!ready}
              title='Pet statistics'
              type='button'
              onClick={() => setPage({})}
            >
              <ChartColumn size={16} />
            </button>
            <button
              aria-label='Remove all pets'
              className='icon-button destructive'
              disabled={!ready || pets.length === 0}
              title='Remove all pets'
              type='button'
              onClick={clear}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </header>

        <Scene mode={mode} pets={pets} progress={progress} reduced={reduced} settings={settings} />

        {pets.length > 0 && (
          <Section
            count={`${pets.length} / ${settings.maxPets}`}
            open={showPets}
            title='In the scene'
            onToggle={() => setShowPets((v) => !v)}
          >
            <ul aria-label='Pets in the scene' className='list scroll roster'>
              {pets.map((p) => {
                const species = byId.get(p.species);
                if (!species) return null;
                return (
                  <li key={p.id} className='item static'>
                    <button
                      aria-haspopup='dialog'
                      aria-label={`Show statistics for ${species.name}`}
                      className='pet-statistics'
                      disabled={!ready}
                      title='Pet statistics'
                      type='button'
                      onClick={() => setPage({ petId: p.id })}
                    >
                      <img alt='' className='pixelated sprite' src={species.idle} />
                      <span className='name'>{species.name}</span>
                      <span className='variant'>
                        {species.variant === 'default' ? '' : species.variant}
                      </span>
                      <ChartColumn aria-hidden size={14} />
                    </button>
                    <button
                      aria-label={`Remove ${species.name}`}
                      className='icon-button small'
                      disabled={!ready}
                      title='Remove'
                      type='button'
                      onClick={() => remove(p.id)}
                    >
                      <X size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        <Section open={showCatalog} title='Add pets' onToggle={() => setShowCatalog((v) => !v)}>
          <Catalog full={full || !ready} onAdd={add} />
        </Section>

        <footer className='footer'>
          <span>Options in Settings → Plugins</span>
          <span>v{__PETS_VERSION__}</span>
        </footer>
      </main>
      {page && (
        <Statistics
          initialState={page}
          mode={mode}
          progress={progress}
          scene={settings.scene}
          onAdd={() => {
            setPage(null);
            setShowCatalog(true);
            requestAnimationFrame(() =>
              document.querySelector<HTMLInputElement>('.search input')?.focus()
            );
          }}
          onClose={() => setPage(null)}
        />
      )}
    </>
  );
};
