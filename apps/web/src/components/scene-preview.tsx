'use client';

import dynamic from 'next/dynamic';

import type { WidgetConfig } from '../lib/config';

const ScenePlaceholder = () => (
  <div aria-busy='true' className='scene-placeholder skeleton' style={{ height: 240 }} />
);

const LazyPetScene = dynamic(() => import('./pet-scene').then((module) => module.PetScene), {
  ssr: false,
  loading: ScenePlaceholder
});

export const ScenePreview = ({ config }: { config: WidgetConfig | null }) =>
  config ? <LazyPetScene config={config} /> : <ScenePlaceholder />;
