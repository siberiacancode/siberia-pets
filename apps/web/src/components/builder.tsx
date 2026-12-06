'use client';

import { useEffect, useState } from 'react';

import type { WidgetConfig } from '../lib/config';

import { byId, catalog, scenes } from '../lib/assets';
import { decodeConfig, defaultConfig, encodeConfig, MAX_PETS } from '../lib/config';
import { PetScene } from './pet-scene';
import { Button } from './ui/button';

const draftKey = 'siberia-pets:widget:v1';
const sizeLabels = { nano: 'Крошечный', small: 'Маленький', medium: 'Средний', large: 'Большой' };

export const Builder = () => {
  const [config, setConfig] = useState(defaultConfig);
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);
  const [pack, setPack] = useState('all');
  const [backdrop, setBackdrop] = useState('checker');
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    const read = () => {
      try {
        const saved = window.location.hash || localStorage.getItem(draftKey);
        if (saved) setConfig(decodeConfig(saved));
      } catch {
        setMessage('Не удалось восстановить настройки. Можно собрать новую сцену.');
      }
      setReady(true);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(draftKey, encodeConfig(config));
    } catch {
      setMessage('Черновик не сохранён: локальное хранилище недоступно. Скопируйте ссылку.');
    }
  }, [config, ready]);

  const hash = encodeConfig(config);
  const widgetUrl = origin ? `${origin}/widget/#${hash}` : '';
  const filtered = catalog.filter(
    (species) =>
      (pack === 'all' || species.pack === pack) &&
      `${species.name} ${species.variant}`.toLowerCase().includes(search.toLowerCase())
  );
  const update = (patch: Partial<WidgetConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
    setMessage('');
  };
  const copy = async () => {
    setUrl(widgetUrl);
    try {
      await navigator.clipboard.writeText(widgetUrl);
      setMessage('Ссылка скопирована.');
    } catch {
      setMessage('Скопируйте ссылку из поля ниже вручную.');
    }
  };

  return (
    <main className='builder'>
      <header className='site-header'>
        <a className='brand' href='/'>
          <img
            alt=''
            className='brand-logo'
            height={42}
            src='/branding/head-sparkles.png'
            width={42}
          />{' '}
          <span>Siberia Pets</span>
        </a>
        <a href='https://github.com/siberiacancode/siberia-pets' rel='noreferrer' target='_blank'>
          GitHub ↗
        </a>
      </header>
      <div className='workspace'>
        <section className='editor panel'>
          <div className='section-title'>
            <h2>Питомцы</h2>
            <span>
              {config.pets.length} / {MAX_PETS}
            </span>
          </div>
          <div className='roster'>
            {config.pets.length === 0 && (
              <p className='hint'>Добавь первого питомца из каталога ниже.</p>
            )}
            {config.pets.map((pet) => (
              <div key={pet.id} className='roster-row'>
                <img alt='' src={byId.get(pet.species)!.idle} />
                <span>{byId.get(pet.species)!.name}</span>
                <select
                  aria-label={`Размер ${byId.get(pet.species)!.name}`}
                  value={pet.size}
                  onChange={(event) =>
                    update({
                      pets: config.pets.map((item) =>
                        item.id === pet.id
                          ? { ...item, size: event.target.value as typeof pet.size }
                          : item
                      )
                    })
                  }
                >
                  {Object.entries(sizeLabels).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </select>
                <Button
                  aria-label={`Удалить ${byId.get(pet.species)!.name}`}
                  size='sm'
                  variant='ghost'
                  onClick={() => update({ pets: config.pets.filter((item) => item.id !== pet.id) })}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <div className='section-title'>
            <h2>Добавить питомца</h2>
            <span>{filtered.length}</span>
          </div>
          <input
            aria-label='Поиск питомцев'
            className='search-input'
            placeholder='Поиск питомцев…'
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(60);
            }}
          />
          <div aria-label='Категория' className='pack-tabs'>
            {[
              ['all', 'Все'],
              ['animals', 'Животные'],
              ['pokemon', 'Pokémon'],
              ['anime', 'Аниме']
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={pack === value}
                onClick={() => {
                  setPack(value);
                  setVisibleCount(60);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className='catalog'>
            {filtered.slice(0, visibleCount).map((species) => (
              <button
                key={species.id}
                className='catalog-card'
                disabled={config.pets.length >= MAX_PETS}
                onClick={() =>
                  update({
                    pets: [
                      ...config.pets,
                      { id: crypto.randomUUID(), species: species.id, size: 'large' }
                    ]
                  })
                }
              >
                <img alt='' loading='lazy' src={species.idle} />
                <span>{species.name}</span>
                <small>{species.variant === 'default' ? species.pack : species.variant}</small>
                <span aria-hidden className='add-mark'>
                  +
                </span>
              </button>
            ))}
            {filtered.length > visibleCount && (
              <Button
                className='catalog-more'
                variant='outline'
                onClick={() => setVisibleCount((count) => count + 60)}
              >
                Показать ещё
              </Button>
            )}
            {filtered.length === 0 && <p className='hint'>Никого не нашли. Попробуй другое имя.</p>}
          </div>
        </section>
        <div className='preview-column'>
          <section className='panel preview-panel'>
            <div className='section-title'>
              <h2>
                <span className='live-dot' /> Предпросмотр
              </h2>
              <span>LIVE</span>
            </div>
            <div className={`preview ${backdrop}`}>
              <PetScene config={config} />
              {config.pets.length === 0 && (
                <span className='preview-empty'>Здесь будут твои питомцы</span>
              )}
            </div>
            <div className='preview-footer'>
              <span>Подложка только для предпросмотра</span>
              <div className='swatches'>
                {[
                  ['checker', 'Прозрачность'],
                  ['night', 'Тёмная'],
                  ['day', 'Светлая']
                ].map(([value, label]) => (
                  <button
                    key={value}
                    aria-label={label}
                    aria-pressed={backdrop === value}
                    className={value}
                    title={label}
                    onClick={() => setBackdrop(value)}
                  />
                ))}
              </div>
            </div>
          </section>
          <section className='panel settings'>
            <div className='section-title'>
              <h2>Настройки сцены</h2>
            </div>
            <div className='settings-grid'>
              <label>
                Окружение
                <select
                  value={config.scene}
                  onChange={(event) => update({ scene: event.target.value })}
                >
                  {scenes.map((scene) => (
                    <option key={scene.id} value={scene.id}>
                      {scene.id === 'none' ? 'Прозрачный фон' : scene.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Тема
                <select
                  value={config.theme}
                  onChange={(event) =>
                    update({ theme: event.target.value as WidgetConfig['theme'] })
                  }
                >
                  <option value='dark'>Тёмная</option>
                  <option value='light'>Светлая</option>
                </select>
              </label>
              <label>
                Скорость
                <select
                  value={config.speed}
                  onChange={(event) =>
                    update({ speed: event.target.value as WidgetConfig['speed'] })
                  }
                >
                  <option value='slow'>Спокойная</option>
                  <option value='normal'>Обычная</option>
                  <option value='fast'>Быстрая</option>
                </select>
              </label>
            </div>
          </section>
          <section className='panel export-panel'>
            <h2>Ссылка на виджет</h2>
            <div className='export-actions'>
              <Button disabled={!ready} onClick={copy}>
                Скопировать ссылку ↗
              </Button>
              <Button asChild variant='outline'>
                <a href={widgetUrl || undefined} rel='noreferrer' target='_blank'>
                  Открыть виджет
                </a>
              </Button>
            </div>
            <label className='url-label'>
              URL виджета
              <input readOnly value={widgetUrl} onFocus={(event) => event.target.select()} />
            </label>
            <p className='status' role='status'>
              {message}
            </p>
            {url && url !== widgetUrl && (
              <p className='hint'>Настройки изменились. Скопируйте новую ссылку.</p>
            )}
            <a className='edit-link' href={origin ? `${origin}/#${hash}` : undefined}>
              Ссылка для редактирования этой сцены ↗
            </a>
          </section>
        </div>
      </div>
      <footer className='site-footer'>
        <span>Siberia Pets</span>
      </footer>
    </main>
  );
};
