import type {
  AchievementRecords,
  BadgeId,
  PetRankingEntry as Entry,
  PetStats,
  PetTotals,
  Scene,
  SceneLayers,
  SharedAchievements,
  PetRankingSort as Sort,
  Species
} from '@siberia-pets/core';
import type { ReactNode } from 'react';

import {
  achievementCompanion,
  petRankingColumns as columns,
  formatPetScore,
  formatTimeTogether,
  rankPets,
  rosterEntries,
  sharedAchievements
} from '@siberia-pets/core';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { AchievementDialog } from './achievement-dialog';
import { ProfileStats } from './profile-stats';
import { AchievementBadge, Icon } from './statistics-icons';

export { Metric } from './profile-stats';

const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

export interface DashboardState {
  expanded?: boolean;
  petId?: string;
  sort?: Sort;
}

const Habitat = ({ layers, pets }: { layers?: SceneLayers | null; pets: Entry[] }) => {
  const floor = layers?.floor ?? layers;
  const images = layers
    ? [layers.floor?.uri, layers.landmark?.uri, layers.midground?.uri, layers.background].filter(
        Boolean
      )
    : [];
  return (
    <div
      style={{
        backgroundImage: images.map((uri) => `url("${uri}")`).join(', '),
        backgroundRepeat: images
          .map((uri) => (uri === layers?.landmark?.uri ? 'no-repeat' : 'repeat-x'))
          .join(', ')
      }}
      className='habitat'
    >
      <div
        className='lineup'
        style={{ bottom: floor ? `${(1 - floor.groundY / floor.height) * 100}%` : '14%' }}
      >
        {pets.map(({ pet, species }) => (
          <span key={pet.id} className='portrait'>
            <img alt='' src={species.idle} />
          </span>
        ))}
      </div>
    </div>
  );
};

const Scenery = ({
  scene,
  theme,
  pets
}: {
  scene?: Scene;
  theme: DashboardData['sceneTheme'];
  pets: Entry[];
}) => (
  <div aria-hidden='true' className='scenery'>
    {theme === 'auto' ? (
      <>
        <div className='day'>
          <Habitat layers={scene?.light} pets={pets} />
        </div>
        <div className='night'>
          <Habitat layers={scene?.dark} pets={pets} />
        </div>
      </>
    ) : (
      <Habitat layers={scene?.[theme]} pets={pets} />
    )}
  </div>
);

interface AchievementsProps {
  achievements: SharedAchievements;
  entries: Entry[];
  expanded: boolean;
  life: DashboardData['life'];
  scene?: Scene;
  theme: DashboardData['sceneTheme'];
  onToggle: () => void;
}

const Achievements = ({
  achievements,
  entries,
  expanded,
  life,
  scene,
  theme,
  onToggle
}: AchievementsProps) => {
  const { all, closest, unlocked } = achievements;
  const [selected, setSelected] = useState<BadgeId>();
  const current = all.find((item) => item.badge === selected);
  return (
    <section
      aria-label='Shared achievements'
      className='achievements'
      id='achievements'
      tabIndex={-1}
    >
      <div className='heading'>
        <h2>Shared achievements</h2>
        <div className='achievement-count'>
          <span>
            {unlocked} of {all.length} unlocked
          </span>
          {expanded && (
            <button
              aria-expanded
              aria-controls='achievement-list'
              aria-label='Collapse achievements'
              title='Collapse achievements'
              type='button'
              onClick={onToggle}
            >
              <Icon name='up' />
            </button>
          )}
        </div>
      </div>
      <ul id='achievement-list'>
        {(expanded ? all : closest).map((item) => (
          <li key={item.badge} data-unlocked={item.unlocked}>
            <AchievementBadge badge={item.badge} unlocked={item.unlocked} />
            <div className='details'>
              <div className='goal'>
                <h3>
                  <button
                    aria-haspopup='dialog'
                    aria-label={`View achievement: ${item.name}`}
                    className='achievement-trigger'
                    type='button'
                    onClick={() => setSelected(item.badge)}
                  >
                    {item.name}
                  </button>
                </h3>
                <span className='status'>
                  {item.unlocked ? (
                    <>
                      <Icon name='check' /> Unlocked
                    </>
                  ) : (
                    item.progress
                  )}
                </span>
              </div>
              <p>{item.description}</p>
              <progress
                aria-label={item.name}
                aria-valuetext={item.progress}
                max={item.goal}
                value={item.value}
              />
            </div>
          </li>
        ))}
      </ul>
      <button
        aria-controls='achievement-list'
        aria-expanded={expanded}
        className='toggle-achievements'
        type='button'
        onClick={onToggle}
      >
        {expanded ? 'Show less' : `Show all ${all.length} achievements`}
        <Icon name={expanded ? 'up' : 'expand'} />
      </button>
      {current && (
        <AchievementDialog
          companion={achievementCompanion(current, entries, life)}
          item={current}
          onDismiss={() => setSelected(undefined)}
        >
          <Scenery pets={[]} scene={scene} theme={theme} />
        </AchievementDialog>
      )}
    </section>
  );
};

function showAchievements() {
  const section = document.getElementById('achievements');
  section?.focus({ preventScroll: true });
  section?.scrollIntoView({ block: 'start' });
}

interface LeaderboardProps {
  entries: Entry[];
  sort: Sort;
  onSelect: (petId: string) => void;
  onSort: (key: Sort) => void;
}

const Leaderboard = ({ entries, sort, onSort, onSelect }: LeaderboardProps) => (
  <section aria-label='Pet ranking' className='ranking'>
    <div className='rank-grid rank-header'>
      <span className='place'>#</span>
      <span className='pet-column'>Pet</span>
      {columns.map(({ key, label, icon }) => (
        <button
          key={key}
          aria-label={`Rank by ${label.toLowerCase()}`}
          aria-pressed={key === sort}
          className='column'
          type='button'
          onClick={() => onSort(key)}
        >
          <Icon name={key === sort ? 'down' : icon} />
          {label}
        </button>
      ))}
      <select
        aria-label='Rank by'
        value={sort}
        onChange={(event) => onSort(event.target.value as Sort)}
      >
        {columns.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </div>
    <ol>
      {entries.map(({ pet, species, name, label }, i) => (
        <li key={pet.id}>
          <button
            className='rank-grid row'
            data-pet-id={pet.id}
            id={`pet-${pet.id}`}
            type='button'
            onClick={() => onSelect(pet.id)}
          >
            <span className='place'>
              <span className='rank' data-place={i + 1}>
                #{i + 1}
              </span>
            </span>
            <span className='pet-name'>
              <img alt='' src={species.idle} />
              <span>
                <strong>{name}</strong>
                <small>{label}</small>
              </span>
            </span>
            {columns.map(({ key, label: metric }) => (
              <span key={key} className='score' data-ranked={key === sort}>
                <span className='sr-only'>{metric} </span>
                {formatPetScore(pet, key)}
              </span>
            ))}
            <Icon name='next' />
          </button>
        </li>
      ))}
    </ol>
  </section>
);

interface DashboardData {
  life?: Record<string, { pats: number; favoriteScene?: string }>;
  records: AchievementRecords;
  scene: string;
  sceneTheme: 'auto' | 'dark' | 'light';
  stats: PetStats[];
  totals: PetTotals;
}

export interface DashboardProps {
  byId: ReadonlyMap<string, Species>;
  data: DashboardData;
  host: 'orca' | 'vscode';
  initialState?: DashboardState;
  scenes: readonly Scene[];
  onAdd: () => void;
  onNavigate?: (state: DashboardState) => void;
  renderWork?: (id: string) => ReactNode;
}

export const Dashboard = ({
  host,
  byId,
  scenes,
  data,
  initialState,
  onAdd,
  onNavigate,
  renderWork
}: DashboardProps) => {
  const [navigation, setNavigation] = useState<DashboardState>(initialState ?? {});
  const { sort = 'steps', petId, expanded = false } = navigation;
  const { stats, scene, sceneTheme, totals } = data;
  const roster = rosterEntries(stats, byId);
  const entries = rankPets(roster, sort);
  const selected = entries.find((entry) => entry.pet.id === petId);
  const currentId = selected?.pet.id;
  const background = scenes.find((item) => item.id === scene);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    onNavigate?.({ sort, expanded, petId: currentId });
  }, [currentId, sort, expanded, onNavigate]);
  const navigate = (next: DashboardState) => {
    setNow(Date.now());
    setNavigation({ expanded, ...next });
  };
  const open = (id: string) => navigate({ sort, petId: id });
  const back = () => navigate({ sort });

  const previousExpandedRef = useRef(expanded);
  useLayoutEffect(() => {
    if (previousExpandedRef.current === expanded) return;
    previousExpandedRef.current = expanded;
    showAchievements();
  }, [expanded]);

  const lastPetRef = useRef<string | undefined>(undefined);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const previous = lastPetRef.current;
    lastPetRef.current = currentId;
    if (currentId && !previous) {
      backButtonRef.current?.closest('main')?.scrollIntoView({ block: 'start' });
      backButtonRef.current?.focus({ preventScroll: true });
    } else if (!currentId && previous) {
      document.getElementById(`pet-${previous}`)?.focus();
    }
  }, [currentId]);

  // Keep the anniversary and time together current even with the sidebar hidden.
  const joinedAt = selected?.pet.joinedAt ?? totals.joinedAt;
  useEffect(() => {
    if (joinedAt === null) return;
    const elapsed = Math.max(0, now - joinedAt);
    const timer = window.setTimeout(() => setNow(Date.now()), 60_000 - (elapsed % 60_000));
    return () => window.clearTimeout(timer);
  }, [joinedAt, now]);

  if (!selected) {
    const achievements = sharedAchievements(totals, data.records, host, now);
    return (
      <main className='statistics-page'>
        {entries.length ? (
          <section className='board'>
            <div className='banner'>
              <Scenery pets={entries.slice(0, 3)} scene={background} theme={sceneTheme} />
              <div className='identity'>
                <h1>Pet leaderboard</h1>
                <div className='overview'>
                  <span>
                    {entries.length} {entries.length === 1 ? 'pet' : 'pets'}
                  </span>
                  <button
                    title='Jump to shared achievements'
                    type='button'
                    onClick={showAchievements}
                  >
                    <Icon name='trophy' />
                    {achievements.unlocked}/{achievements.all.length} unlocked
                  </button>
                </div>
              </div>
            </div>
            <Leaderboard
              entries={entries}
              sort={sort}
              onSelect={open}
              onSort={(key) => navigate({ sort: key })}
            />
          </section>
        ) : (
          <section className='empty'>
            <img alt='' height='100' src={byId.get('animals:cat:ginger')?.idle} width='100' />
            <h1>Pet leaderboard</h1>
            <p>Add a pet to start tracking distance, active time and balls caught.</p>
            <button className='primary' type='button' onClick={onAdd}>
              <Icon name='add' /> Add pet
            </button>
          </section>
        )}
        <Achievements
          achievements={achievements}
          entries={roster}
          expanded={expanded}
          life={data.life}
          scene={background}
          theme={sceneTheme}
          onToggle={() => navigate({ sort, expanded: !expanded })}
        />
      </main>
    );
  }

  const { pet, name, label } = selected;
  const index = entries.indexOf(selected);
  const move = (offset: number) =>
    open(entries[(index + offset + entries.length) % entries.length].pet.id);
  return (
    <main
      className='statistics-page pet-page'
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          back();
        }
      }}
    >
      <header>
        <button ref={backButtonRef} className='back' type='button' onClick={back}>
          <Icon name='previous' /> Leaderboard
        </button>
        {entries.length > 1 && (
          <div className='switcher'>
            <button
              aria-label='Previous pet'
              title='Previous pet'
              type='button'
              onClick={() => move(-1)}
            >
              <Icon name='previous' />
            </button>
            <select
              aria-label='Select pet'
              value={pet.id}
              onChange={(event) => open(event.target.value)}
            >
              {entries.map((entry, i) => (
                <option key={entry.pet.id} value={entry.pet.id}>
                  {i + 1}. {entry.name}
                  {entry.species.variant === 'default' ? '' : ` · ${entry.species.variant}`}
                </option>
              ))}
            </select>
            <button aria-label='Next pet' title='Next pet' type='button' onClick={() => move(1)}>
              <Icon name='next' />
            </button>
          </div>
        )}
      </header>
      <section aria-label='Pet profile' className='profile'>
        <div className='banner'>
          <Scenery pets={[selected]} scene={background} theme={sceneTheme} />
          <div aria-live='polite' className='identity'>
            <div className='category'>{label}</div>
            <h1>{name}</h1>
            <strong>{formatTimeTogether(now - pet.joinedAt)}</strong>
            <div className='joined'>Joined {date.format(pet.joinedAt)}</div>
          </div>
        </div>
        <ProfileStats life={data.life?.[pet.id]} pet={pet}>
          {renderWork?.(pet.id)}
        </ProfileStats>
      </section>
    </main>
  );
};
