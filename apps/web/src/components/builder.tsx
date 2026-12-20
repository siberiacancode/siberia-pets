'use client';

import type { PetStats } from '@siberia-pets/core';
import type { MouseEvent } from 'react';

import { PetCard, usePetProgress } from '@siberia-pets/pet-card';
import { useEffect, useRef, useState } from 'react';
import { IntlProvider, useIntl } from 'react-intl';

import type { WidgetConfig } from '../lib/config';

import { byId, catalog, scenes } from '../lib/assets';
import { decodeConfig, defaultConfig, encodeConfig, MAX_PETS } from '../lib/config';
import { messages } from '../lib/messages';
import { PlatformLinks } from './platform-links';
import { ScenePreview } from './scene-preview';
import { Button } from './ui/button';
import { ButtonGroup } from './ui/button-group';
import { ExternalLinkIcon } from './ui/external-link-icon';
import { Select } from './ui/select';

const draftKey = 'siberia-pets:widget:v1';
const sizeLabels = { nano: 'Крошечный', small: 'Маленький', medium: 'Средний', large: 'Большой' };
const localeKey = 'siberia-pets:locale';
const progressKey = 'siberia-pets:progress:v1';
function parseProgress(value: string | null): unknown {
  try {
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}
const progressStorage = {
  load: () => parseProgress(localStorage.getItem(progressKey)),
  save: (stats: PetStats[]) => localStorage.setItem(progressKey, JSON.stringify(stats))
};

const BuilderContent = ({
  locale,
  setLocale
}: {
  locale: 'en' | 'ru' | 'zh';
  setLocale: (locale: 'en' | 'ru' | 'zh') => void;
}) => {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id, defaultMessage: id });
  const [config, setConfig] = useState(defaultConfig);
  const [ready, setReady] = useState(false);
  const [statsId, setStatsId] = useState<string>();
  const progress = usePetProgress(config.pets, progressStorage, ready);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);
  const [pack, setPack] = useState('pokemon');
  const [activeDialog, setActiveDialog] = useState<'pets' | 'scenes' | 'settings' | null>(null);
  const builderRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sceneDialogRef = useRef<HTMLDialogElement>(null);
  const selectedSceneRef = useRef<HTMLButtonElement>(null);
  const settingsDialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [origin, setOrigin] = useState('');
  const [toast, setToast] = useState<{ message: string } | null>(null);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === progressKey) progress.merge(parseProgress(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [progress]);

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
    if (!activeDialog && !statsId) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [activeDialog, statsId]);

  useEffect(() => {
    if (activeDialog === 'pets') searchRef.current?.focus();
  }, [activeDialog]);

  const openPets = () => {
    dialogRef.current?.showModal();
    setActiveDialog('pets');
  };
  const openScenes = () => {
    sceneDialogRef.current?.showModal();
    selectedSceneRef.current?.focus();
    selectedSceneRef.current?.scrollIntoView({ block: 'nearest' });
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
  const widgetUrl = origin ? `${origin}/pets/widget/#${hash}` : '';
  const query = search.trim().toLowerCase().replace(/^#/, '');
  const filtered = catalog
    .filter(
      (species) =>
        species.pack === pack &&
        (!query ||
          `${species.name} ${species.variant}`.toLowerCase().includes(query) ||
          (species.dexId != null &&
            /^\d+$/.test(query) &&
            (species.dexId === Number(query) ||
              String(species.dexId).padStart(3, '0').startsWith(query))))
    )
    .sort((a, b) =>
      pack === 'pokemon'
        ? (a.dexId ?? Infinity) - (b.dexId ?? Infinity) || a.variant.localeCompare(b.variant)
        : a.name.localeCompare(b.name)
    );
  const update = (patch: Partial<WidgetConfig>) => {
    setConfig((current) => ({ ...current, ...patch }));
    setMessage('');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(widgetUrl);
      setMessage('');
      setToast({ message: t('Ссылка скопирована') });
    } catch {
      setMessage(t('Скопируйте ссылку из поля вручную.'));
    }
  };

  return (
    <main ref={builderRef} className='builder'>
      <div className='builder-shell'>
        <header className='tool-header'>
          <a className='brand' href='/pets/'>
            <img
              alt=''
              className='brand-logo'
              height={64}
              src='/pets/branding/head-sparkles.png'
              width={64}
            />
            <div>
              <h1>Siberia Pets</h1>
            </div>
          </a>
          <div className='header-tools'>
            <div
              aria-busy={!ready}
              className={ready ? 'language-control' : 'language-control skeleton'}
              inert={!ready}
            >
              <Select
                options={[
                  { value: 'ru', label: 'Русский' },
                  { value: 'en', label: 'English' },
                  { value: 'zh', label: '中文' }
                ]}
                ariaLabel={t('Язык интерфейса')}
                className='language-select'
                container={builderRef.current}
                value={locale}
                onChange={(value) => {
                  const next = value as 'en' | 'ru' | 'zh';
                  setLocale(next);
                  localStorage.setItem(localeKey, next);
                  document.documentElement.lang = next === 'zh' ? 'zh-CN' : next;
                }}
              />
            </div>
            <PlatformLinks className='header-links' />
          </div>
        </header>

        <section aria-label={t('Ссылка и управление виджетом')} className='tool-toolbar'>
          <div
            aria-busy={!ready}
            className={ready ? 'widget-link' : 'widget-link skeleton'}
            inert={!ready}
          >
            <input
              readOnly
              aria-label={t('Ссылка на виджет')}
              autoComplete='off'
              name='widget-url'
              spellCheck={false}
              type='url'
              value={widgetUrl}
              onFocus={(event) => event.target.select()}
            />
            <a
              aria-label={t('Открыть виджет')}
              className='link-action'
              href={widgetUrl || undefined}
              rel='noreferrer'
              target='_blank'
              title={t('Открыть виджет')}
            >
              <ExternalLinkIcon />
            </a>
            <button
              aria-label={t('Скопировать ссылку')}
              className='link-action copy-action'
              disabled={!ready}
              title={t('Скопировать ссылку')}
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
          <ButtonGroup aria-label={t('Управление виджетом')} className='catalog-actions'>
            <Button
              aria-controls='pet-dialog'
              aria-haspopup='dialog'
              aria-label={t('Питомцы')}
              disabled={!ready}
              size='sm'
              title={t('Питомцы')}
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
              aria-label={t('Фон')}
              disabled={!ready}
              size='sm'
              title={t('Фон')}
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
              aria-haspopup='dialog'
              aria-label={t('Статистика питомца')}
              disabled={!ready || !config.pets.length}
              size='sm'
              title={t('Статистика питомца')}
              variant='outline'
              onClick={() => setStatsId(config.pets[0]?.id)}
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
                <path d='M4 3v17h17M9 15V9m5 6V4m5 11v-4' />
              </svg>
            </Button>
            <Button
              aria-controls='settings-dialog'
              aria-haspopup='dialog'
              aria-label={t('Настройки')}
              disabled={!ready}
              size='sm'
              title={t('Настройки')}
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
          {message && t(message)}
        </p>

        <section aria-label={t('Предпросмотр виджета')} className='preview'>
          <ScenePreview config={ready ? config : null} progress={progress} />
        </section>

        <footer className='tool-footer'>
          <p>
            © 2026 Siberia Pets. Released under the{' '}
            <a
              href='https://github.com/siberiacancode/siberia-pets/blob/main/LICENSE'
              rel='noreferrer'
              target='_blank'
            >
              MIT License
            </a>
            . Made with care by{' '}
            <a
              href='https://github.com/siberiacancode/siberia-pets'
              rel='noreferrer'
              target='_blank'
            >
              siberiacancode
            </a>
            .
          </p>
        </footer>
      </div>

      {statsId && (
        <PetCard
          byId={byId}
          id={statsId}
          locale={locale}
          pets={config.pets}
          progress={progress}
          onClose={() => setStatsId(undefined)}
        />
      )}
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
            {t('Питомцы')}{' '}
            <span className='pet-count'>
              {config.pets.length} / {MAX_PETS}
            </span>
          </h2>
          <div className='dialog-header-actions'>
            <Button
              aria-label={t('Удалить всех питомцев')}
              className='clear-pets'
              disabled={config.pets.length === 0}
              size='sm'
              title={t('Удалить всех питомцев')}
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
            <button aria-label={t('Закрыть каталог')} className='close-dialog' onClick={closePets}>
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
        <section aria-label={t('Питомцы на сцене')} className='dialog-roster'>
          <div className='roster'>
            {config.pets.length === 0 && (
              <p className='hint'>{t('Выберите питомца в каталоге ниже.')}</p>
            )}
            {config.pets.map((pet) => (
              <div key={pet.id} className='roster-row'>
                <button
                  aria-haspopup='dialog'
                  aria-label={`${t('Статистика питомца')} ${byId.get(pet.species)!.name}`}
                  className='roster-stats'
                  title={t('Статистика питомца')}
                  onClick={() => setStatsId(pet.id)}
                >
                  <img alt='' height={40} src={byId.get(pet.species)!.idle} width={40} />
                  <span>{byId.get(pet.species)!.name}</span>
                </button>
                <button
                  aria-label={`${t('Удалить')} ${byId.get(pet.species)!.name}`}
                  className='remove-pet'
                  title={t('Удалить')}
                  onClick={() => update({ pets: config.pets.filter((item) => item.id !== pet.id) })}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>
        <section aria-label={t('Каталог питомцев')} className='pet-picker'>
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
                aria-label={t('Поиск питомцев по имени или ID')}
                autoComplete='off'
                className='search-input'
                name='pet-search'
                placeholder={t('Поиск по имени или #ID…')}
                type='search'
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleCount(60);
                }}
              />
            </div>
            <div aria-label={t('Категория питомцев')} className='category-tabs' role='group'>
              {[
                ['pokemon', 'Pokémon'],
                ['animals', t('Животные')],
                ['anime', t('Аниме')]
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
                aria-label={`${t('Добавить')} ${species.name}${species.variant === 'default' ? '' : ` · ${species.variant}`}`}
                className='catalog-card'
                disabled={config.pets.length >= MAX_PETS}
                onClick={() =>
                  update({
                    pets: [...config.pets, { id: crypto.randomUUID(), species: species.id }]
                  })
                }
              >
                <img alt='' height={56} loading='lazy' src={species.idle} width={56} />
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
                {t('Показать ещё')}
              </Button>
            )}
            {filtered.length === 0 && <p className='hint'>{t('Ничего не найдено.')}</p>}
          </div>
          {config.pets.length >= MAX_PETS && (
            <p className='hint' role='status'>
              {t('На сцене может быть не больше')} {MAX_PETS} {t('питомцев.')}
            </p>
          )}
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closePets}>
            {t('Готово')}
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
          <h2 id='scene-dialog-heading'>{t('Сменить фон')}</h2>
          <button
            aria-label={t('Закрыть каталог сцен')}
            className='close-dialog'
            onClick={closeScenes}
          >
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
        <section aria-label={t('Каталог сцен')} className='scene-picker'>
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
                  ref={config.scene === scene.id ? selectedSceneRef : undefined}
                  aria-pressed={config.scene === scene.id}
                  className='scene-card'
                  onClick={() => update({ scene: scene.id })}
                >
                  {config.scene === scene.id && (
                    <svg
                      aria-hidden='true'
                      className='scene-check'
                      fill='none'
                      stroke='currentColor'
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth='2.5'
                      viewBox='0 0 24 24'
                    >
                      <path d='m5 12 4 4L19 6' />
                    </svg>
                  )}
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
                  <span>{scene.id === 'none' ? t('Прозрачный фон') : scene.name}</span>
                </button>
              );
            })}
          </div>
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closeScenes}>
            {t('Готово')}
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
          <h2 id='settings-dialog-heading'>{t('Настройки')}</h2>
          <button
            aria-label={t('Закрыть настройки')}
            className='close-dialog'
            onClick={closeSettings}
          >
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
        <section aria-label={t('Настройки виджета')} className='settings'>
          <div className='setting-row'>
            <label htmlFor='theme'>{t('Тема виджета')}</label>
            <Select
              options={[
                { value: 'dark', label: t('Тёмная') },
                { value: 'light', label: t('Светлая') }
              ]}
              ariaLabel={t('Тема виджета')}
              container={settingsDialogRef.current}
              id='theme'
              value={config.theme}
              onChange={(value) => update({ theme: value as WidgetConfig['theme'] })}
            />
          </div>
          <div className='setting-row'>
            <label htmlFor='pet-size'>{t('Размер')}</label>
            <Select
              options={Object.entries(sizeLabels).map(([value, name]) => ({
                value,
                label: t(name)
              }))}
              ariaLabel={t('Размер')}
              container={settingsDialogRef.current}
              id='pet-size'
              value={config.size}
              onChange={(value) => update({ size: value as WidgetConfig['size'] })}
            />
          </div>
          <div className='setting-row'>
            <label htmlFor='speed'>{t('Скорость')}</label>
            <Select
              options={[
                { value: 'slow', label: t('Спокойная') },
                { value: 'normal', label: t('Обычная') },
                { value: 'fast', label: t('Быстрая') }
              ]}
              ariaLabel={t('Скорость')}
              container={settingsDialogRef.current}
              id='speed'
              value={config.speed}
              onChange={(value) => update({ speed: value as WidgetConfig['speed'] })}
            />
          </div>
          <div className='setting-row'>
            <div className='setting-label'>
              <label htmlFor='interactions'>{t('Взаимодействие')}</label>
              <span className='setting-help-container'>
                <button
                  aria-describedby='interactions-tooltip'
                  aria-label={t('Взаимодействие')}
                  className='setting-help'
                  type='button'
                >
                  <span aria-hidden='true'>?</span>
                </button>
                <span className='setting-tooltip' id='interactions-tooltip' role='tooltip'>
                  {t('Перемещение и бросание питомцев')}
                </span>
              </span>
            </div>
            <input
              checked={config.throwPets || config.petOnClick}
              className='setting-switch'
              id='interactions'
              role='switch'
              type='checkbox'
              onChange={(event) =>
                update({
                  throwPets: event.currentTarget.checked,
                  petOnClick: event.currentTarget.checked
                })
              }
            />
          </div>
          <div className='setting-row'>
            <div className='setting-label'>
              <label htmlFor='throwBall'>{t('Мяч')}</label>
              <span className='setting-help-container'>
                <button
                  aria-describedby='ball-tooltip'
                  aria-label={t('Мяч')}
                  className='setting-help'
                  type='button'
                >
                  <span aria-hidden='true'>?</span>
                </button>
                <span className='setting-tooltip' id='ball-tooltip' role='tooltip'>
                  {t('Позволяет бросать мяч на сцену')}
                </span>
              </span>
            </div>
            <input
              checked={config.throwBall}
              className='setting-switch'
              id='throwBall'
              role='switch'
              type='checkbox'
              onChange={(event) => update({ throwBall: event.currentTarget.checked })}
            />
          </div>
        </section>
        <div className='dialog-footer'>
          <Button size='sm' onClick={closeSettings}>
            {t('Готово')}
          </Button>
        </div>
      </dialog>
      <div aria-atomic='true' aria-live='polite' className='toast-region' role='status'>
        {toast && (
          <div className='toast'>
            <span aria-hidden='true' className='toast-check'>
              ✓
            </span>
            <span>{t(toast.message)}</span>
            <button aria-label={t('Закрыть уведомление')} onClick={() => setToast(null)}>
              ×
            </button>
          </div>
        )}
      </div>
    </main>
  );
};

export const Builder = () => {
  const [locale, setLocale] = useState<'en' | 'ru' | 'zh'>('ru');
  useEffect(() => {
    const saved = localStorage.getItem(localeKey);
    if (saved === 'en' || saved === 'zh') setLocale(saved);
  }, []);
  return (
    <IntlProvider defaultLocale='ru' locale={locale} messages={messages[locale]}>
      <BuilderContent locale={locale} setLocale={setLocale} />
    </IntlProvider>
  );
};
