'use client';

import type { MouseEvent } from 'react';

import { useEffect, useRef, useState } from 'react';

import type { WidgetConfig } from '../lib/config';

import { byId, catalog, scenes } from '../lib/assets';
import { decodeConfig, defaultConfig, encodeConfig, MAX_PETS } from '../lib/config';
import { PetScene } from './pet-scene';
import { PlatformLinks } from './platform-links';
import { Button } from './ui/button';
import { ButtonGroup } from './ui/button-group';
import { ExternalLinkIcon } from './ui/external-link-icon';

const draftKey = 'siberia-pets:widget:v1';
const sizeLabels = { nano: 'Крошечный', small: 'Маленький', medium: 'Средний', large: 'Большой' };

export const Builder = () => {
  const [config, setConfig] = useState(defaultConfig);
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);
  const [pack, setPack] = useState('pokemon');
  const [activeDialog, setActiveDialog] = useState<'pets' | 'scenes' | 'settings' | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sceneDialogRef = useRef<HTMLDialogElement>(null);
  const settingsDialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [origin, setOrigin] = useState('');
  const [toast, setToast] = useState<{ message: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(setToast, 3000, null);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  useEffect(() => {
    if (!activeDialog) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [activeDialog]);

  useEffect(() => {
    if (activeDialog === 'pets') searchRef.current?.focus();
  }, [activeDialog]);

  const openPets = () => {
    dialogRef.current?.showModal();
    setActiveDialog('pets');
  };
  const openScenes = () => {
    sceneDialogRef.current?.showModal();
    setActiveDialog('scenes');
  };
  const openSettings = () => {
    settingsDialogRef.current?.showModal();
    setActiveDialog('settings');
  };
  const closeSettings = () => settingsDialogRef.current?.close();
  const closePets = () => dialogRef.current?.close();
  const closeScenes = () => sceneDialogRef.current?.close();
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      event.currentTarget.close();
  };

  const hash = encodeConfig(config);
  const widgetUrl = origin ? `${origin}/widget/#${hash}` : '';
  const query = search.trim().toLowerCase().replace(/^#/, '');
  const filtered = catalog.filter(
    (species) =>
      species.pack === pack &&
      (!query ||
        `${species.name} ${species.variant}`.toLowerCase().includes(query) ||
        (species.dexId != null &&
          /^\d+$/.test(query) &&
          (species.dexId === Number(query) ||
            String(species.dexId).padStart(3, '0').startsWith(query))))
  );
  const update = (patch: Partial<WidgetConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
    setMessage('');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(widgetUrl);
      setMessage('');
      setToast({ message: 'Ссылка скопирована' });
    } catch {
      setMessage('Скопируйте ссылку из поля вручную.');
    }
  };

  return (
    <main className='builder'>
      <div className='builder-shell'>
        <header className='tool-header'>
          <a className='brand' href='/'>
            <img
              alt=''
              className='brand-logo'
              height={64}
              src='/branding/head-sparkles.png'
              width={64}
            />
            <div>
              <h1>Siberia Pets</h1>
            </div>
          </a>
          <PlatformLinks className='header-links' />
        </header>

        <section aria-label='Ссылка и управление виджетом' className='tool-toolbar'>
          <div className='widget-link'>
            <input
              readOnly
              aria-label='Ссылка на виджет'
              autoComplete='off'
              name='widget-url'
              spellCheck={false}
              type='url'
              value={widgetUrl}
              onFocus={(event) => event.target.select()}
            />
            <a
              aria-label='Открыть виджет'
              className='link-action'
              href={widgetUrl || undefined}
              rel='noreferrer'
              target='_blank'
              title='Открыть виджет'
            >
              <ExternalLinkIcon />
            </a>
            <button
              aria-label='Скопировать ссылку'
              className='link-action copy-action'
              disabled={!ready}
              title='Скопировать ссылку'
              onClick={copy}
            >
              <svg
                aria-hidden='true'
                fill='none'
                height='16'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='16'
              >
                <rect height='13' rx='2' width='13' x='8' y='8' />
                <path d='M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3' />
              </svg>
            </button>
          </div>
          <ButtonGroup aria-label='Управление виджетом' className='catalog-actions'>
            <Button
              aria-controls='pet-dialog'
              aria-haspopup='dialog'
              aria-label='Питомцы'
              disabled={!ready}
              size='sm'
              title='Питомцы'
              variant='outline'
              onClick={openPets}
            >
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <path d='M12 5v14M5 12h14' />
              </svg>
            </Button>
            <Button
              aria-controls='scene-dialog'
              aria-haspopup='dialog'
              aria-label='Фон'
              disabled={!ready}
              size='sm'
              title='Фон'
              variant='outline'
              onClick={openScenes}
            >
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <rect height='18' rx='2' width='18' x='3' y='3' />
                <circle cx='8.5' cy='8.5' r='1.5' />
                <path d='m21 15-5-5L5 21' />
              </svg>
            </Button>
            <Button
              aria-controls='settings-dialog'
              aria-haspopup='dialog'
              aria-label='Настройки'
              disabled={!ready}
              size='sm'
              title='Настройки'
              variant='outline'
              onClick={openSettings}
            >
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <path d='M4 6h4m4 0h8M4 12h10m4 0h2M4 18h2m4 0h10' />
                <path d='M8 3v6m6 0v6M6 15v6' />
              </svg>
            </Button>
          </ButtonGroup>
        </section>
        <p className='status' role='status'>
          {message}
        </p>

        <section aria-label='Предпросмотр виджета' className='preview'>
          <PetScene config={config} />
        </section>

        <footer className='tool-footer'>
          <p>
            © 2026 Siberia Pets ·{' '}
            <a
              href='https://github.com/siberiacancode/siberia-pets/blob/main/LICENSE'
              rel='noreferrer'
              target='_blank'
            >
              MIT
            </a>
          </p>
          <PlatformLinks variant='text' />
        </footer>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby='pet-dialog-heading'
        className='pet-dialog'
        id='pet-dialog'
        onClick={closeOnBackdrop}
        onClose={() => setActiveDialog(null)}
      >
        <div className='dialog-header'>
          <h2 id='pet-dialog-heading'>
            Питомцы{' '}
            <span className='pet-count'>
              {config.pets.length} / {MAX_PETS}
            </span>
          </h2>
          <div className='dialog-header-actions'>
            <Button
              aria-label='Удалить всех питомцев'
              className='clear-pets'
              disabled={config.pets.length === 0}
              size='sm'
              title='Удалить всех питомцев'
              variant='ghost'
              onClick={() => update({ pets: [] })}
            >
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <path d='M3 6h18M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7' />
              </svg>
            </Button>
            <button aria-label='Закрыть каталог' className='close-dialog' onClick={closePets}>
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <path d='m6 6 12 12M18 6 6 18' />
              </svg>
            </button>
          </div>
        </div>
        <section aria-label='Питомцы на сцене' className='dialog-roster'>
          <div className='roster'>
            {config.pets.length === 0 && <p className='hint'>Выберите питомца в каталоге ниже.</p>}
            {config.pets.map((pet) => (
              <div key={pet.id} className='roster-row'>
                <img alt='' height={28} src={byId.get(pet.species)!.idle} width={28} />
                <span>{byId.get(pet.species)!.name}</span>
                <button
                  aria-label={`Удалить ${byId.get(pet.species)!.name}`}
                  className='remove-pet'
                  title='Удалить'
                  onClick={() => update({ pets: config.pets.filter((item) => item.id !== pet.id) })}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>
        <section aria-label='Каталог питомцев' className='pet-picker'>
          <div className='catalog-filters'>
            <div className='catalog-search'>
              <svg
                aria-hidden='true'
                fill='none'
                height='18'
                stroke='currentColor'
                strokeLinecap='round'
                strokeWidth='1.8'
                viewBox='0 0 24 24'
                width='18'
              >
                <circle cx='10.5' cy='10.5' r='7.5' />
                <path d='m16 16 5 5' />
              </svg>
              <input
                ref={searchRef}
                aria-label='Поиск питомцев по имени или ID'
                autoComplete='off'
                className='search-input'
                name='pet-search'
                placeholder='Поиск по имени или #ID…'
                type='search'
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleCount(60);
                }}
              />
            </div>
            <div aria-label='Категория питомцев' className='category-tabs' role='group'>
              {[
                ['pokemon', 'Pokémon'],
                ['animals', 'Животные'],
                ['anime', 'Аниме']
              ].map(([value, name]) => (
                <button
                  key={value}
                  aria-pressed={pack === value}
                  onClick={() => {
                    setPack(value);
                    setVisibleCount(60);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className='catalog'>
            {filtered.slice(0, visibleCount).map((species) => (
              <button
                key={species.id}
                aria-label={`Добавить ${species.name}${species.variant === 'default' ? '' : ` · ${species.variant}`}`}
                className='catalog-card'
                disabled={config.pets.length >= MAX_PETS}
                onClick={() =>
                  update({
                    pets: [...config.pets, { id: crypto.randomUUID(), species: species.id }]
                  })
                }
              >
                <img alt='' height={40} loading='lazy' src={species.idle} width={40} />
                <span>{species.name}</span>
                {species.variant !== 'default' && <small>{species.variant}</small>}
              </button>
            ))}
            {filtered.length > visibleCount && (
              <Button
                className='catalog-more'
                size='sm'
                variant='ghost'
                onClick={() => setVisibleCount((count) => count + 60)}
              >
                Показать ещё
              </Button>
            )}
            {filtered.length === 0 && <p className='hint'>Ничего не найдено.</p>}
          </div>
          {config.pets.length >= MAX_PETS && (
            <p className='hint' role='status'>
              На сцене может быть не больше {MAX_PETS} питомцев.
            </p>
          )}
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closePets}>
            Готово
          </Button>
        </div>
      </dialog>
      <dialog
        ref={sceneDialogRef}
        aria-labelledby='scene-dialog-heading'
        className='pet-dialog'
        id='scene-dialog'
        onClick={closeOnBackdrop}
        onClose={() => setActiveDialog(null)}
      >
        <div className='dialog-header'>
          <h2 id='scene-dialog-heading'>Сменить фон</h2>
          <button aria-label='Закрыть каталог сцен' className='close-dialog' onClick={closeScenes}>
            <svg
              aria-hidden='true'
              fill='none'
              height='18'
              stroke='currentColor'
              strokeLinecap='round'
              strokeWidth='1.8'
              viewBox='0 0 24 24'
              width='18'
            >
              <path d='m6 6 12 12M18 6 6 18' />
            </svg>
          </button>
        </div>
        <section aria-label='Каталог сцен' className='scene-picker'>
          <div className='scene-grid'>
            {scenes.map((scene) => {
              const layers = scene[config.theme];
              const thumbnailLayers = layers
                ? [
                    layers.floor?.uri,
                    layers.landmark?.uri,
                    layers.midground?.uri,
                    layers.background
                  ].filter(Boolean)
                : [];
              return (
                <button
                  key={scene.id}
                  aria-pressed={config.scene === scene.id}
                  className='scene-card'
                  onClick={() => update({ scene: scene.id })}
                >
                  {layers ? (
                    <div
                      style={{
                        backgroundImage: thumbnailLayers.map((uri) => `url("${uri}")`).join(', '),
                        backgroundSize: 'auto 100%',
                        backgroundPosition: 'center',
                        backgroundRepeat: thumbnailLayers
                          .map((uri) => (uri === layers.landmark?.uri ? 'no-repeat' : 'repeat-x'))
                          .join(', ')
                      }}
                      aria-hidden='true'
                      className='scene-thumbnail'
                    />
                  ) : (
                    <div aria-hidden='true' className='transparent-thumbnail'>
                      <svg
                        fill='none'
                        height='28'
                        stroke='currentColor'
                        strokeWidth='1.5'
                        viewBox='0 0 24 24'
                        width='28'
                      >
                        <rect height='18' rx='3' width='18' x='3' y='3' />
                        <path d='m5 19 14-14' />
                      </svg>
                    </div>
                  )}
                  <span>{scene.id === 'none' ? 'Прозрачный фон' : scene.name}</span>
                </button>
              );
            })}
          </div>
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closeScenes}>
            Готово
          </Button>
        </div>
      </dialog>
      <dialog
        ref={settingsDialogRef}
        aria-labelledby='settings-dialog-heading'
        className='pet-dialog settings-dialog'
        id='settings-dialog'
        onClick={closeOnBackdrop}
        onClose={() => setActiveDialog(null)}
      >
        <div className='dialog-header'>
          <h2 id='settings-dialog-heading'>Настройки</h2>
          <button aria-label='Закрыть настройки' className='close-dialog' onClick={closeSettings}>
            <svg
              aria-hidden='true'
              fill='none'
              height='18'
              stroke='currentColor'
              strokeLinecap='round'
              strokeWidth='1.8'
              viewBox='0 0 24 24'
              width='18'
            >
              <path d='m6 6 12 12M18 6 6 18' />
            </svg>
          </button>
        </div>
        <section aria-label='Настройки виджета' className='settings'>
          <div className='setting-row'>
            <label htmlFor='theme'>Тема</label>
            <select
              id='theme'
              name='theme'
              value={config.theme}
              onChange={(event) => update({ theme: event.target.value as WidgetConfig['theme'] })}
            >
              <option value='dark'>Тёмная</option>
              <option value='light'>Светлая</option>
            </select>
          </div>
          <div className='setting-row'>
            <label htmlFor='pet-size'>Размер</label>
            <select
              id='pet-size'
              name='pet-size'
              value={config.size}
              onChange={(event) => update({ size: event.target.value as WidgetConfig['size'] })}
            >
              {Object.entries(sizeLabels).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className='setting-row'>
            <label htmlFor='speed'>Скорость</label>
            <select
              id='speed'
              name='speed'
              value={config.speed}
              onChange={(event) => update({ speed: event.target.value as WidgetConfig['speed'] })}
            >
              <option value='slow'>Спокойная</option>
              <option value='normal'>Обычная</option>
              <option value='fast'>Быстрая</option>
            </select>
          </div>
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closeSettings}>
            Готово
          </Button>
        </div>
      </dialog>
      <div aria-atomic='true' aria-live='polite' className='toast-region' role='status'>
        {toast && (
          <div className='toast'>
            <span aria-hidden='true' className='toast-check'>
              ✓
            </span>
            <span>{toast.message}</span>
            <button aria-label='Закрыть уведомление' onClick={() => setToast(null)}>
              ×
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
