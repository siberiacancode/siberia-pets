import type { Species } from '@siberia-pets/core';

import { searchCatalog } from '@siberia-pets/core';
import { Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { catalog } from './assets';

/** Searchable list of every pet; pressing a row adds that pet to the scene. */
export const Catalog = ({ onAdd, full }: { onAdd: (species: string) => void; full: boolean }) => {
  const [pack, setPack] = useState<Species['pack']>('pokemon');
  const [query, setQuery] = useState('');
  const [shiny, setShiny] = useState(false);
  const items = useMemo(() => searchCatalog(catalog, pack, query, shiny), [pack, query, shiny]);

  return (
    <div className='catalog'>
      <label className='search'>
        <Search aria-hidden size={14} />
        <input
          aria-label='Search pets'
          placeholder='Search by name or #ID'
          spellCheck={false}
          type='search'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className='tabs' role='tablist'>
        {(['pokemon', 'animals', 'anime'] as const).map((value) => (
          <button
            key={value}
            aria-selected={pack === value}
            className='tab'
            role='tab'
            type='button'
            onClick={() => {
              setPack(value);
              setQuery('');
            }}
          >
            {value === 'pokemon' ? 'Pokémon' : value === 'anime' ? 'Anime' : 'Animals'}
          </button>
        ))}
      </div>
      {pack === 'pokemon' && (
        <div className='row-between'>
          <span className='hint'>National Pokédex</span>
          <button
            aria-pressed={shiny}
            className={`chip${shiny ? ' on' : ''}`}
            type='button'
            onClick={() => setShiny((v) => !v)}
          >
            <Sparkles aria-hidden size={12} />
            Shiny
          </button>
        </div>
      )}
      {full && (
        <p className='note'>Pet limit reached. Remove a pet or raise the limit in Settings.</p>
      )}
      <ul aria-label='Pets to add' className='list scroll'>
        {items.length === 0 && <li className='empty'>No pets found</li>}
        {items.map((item) => (
          <li key={item.id}>
            <button
              aria-label={`Add ${item.name}${item.variant === 'default' ? '' : ` · ${item.variant}`}`}
              className='item'
              disabled={full}
              type='button'
              onClick={() => onAdd(item.id)}
            >
              <img alt='' className='pixelated sprite' loading='lazy' src={item.idle} />
              {item.dexId != null && (
                <span className='dex'>#{String(item.dexId).padStart(3, '0')}</span>
              )}
              <span className='name'>{item.name}</span>
              {item.pack === 'animals' && <span className='variant'>{item.variant}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
