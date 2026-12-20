import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { loadSprites } from './assets';
import { Panel } from './panel';

import '@siberia-pets/pet-card/statistics.css';
import './styles.css';

const root = createRoot(document.getElementById('root')!);
loadSprites().then(
  () =>
    root.render(
      <StrictMode>
        <Panel />
      </StrictMode>
    ),
  () =>
    root.render(
      <p className='load-error'>
        Could not load the pets. Reload the panel or reinstall the plugin.
      </p>
    )
);
