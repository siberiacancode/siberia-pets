'use client';
import { useEffect, useState } from 'react';

import type { WidgetConfig } from '../lib/config';

import { decodeConfig } from '../lib/config';
import { PetScene } from './pet-scene';

export const Widget = () => {
  const [config, setConfig] = useState<WidgetConfig | null>(null);
  useEffect(() => {
    const read = () => {
      try {
        setConfig(decodeConfig(window.location.hash));
      } catch {
        setConfig(null);
        console.error('Siberia Pets: некорректная ссылка. Создайте новую в конструкторе.');
      }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return <main className='widget'>{config && <PetScene config={config} />}</main>;
};
