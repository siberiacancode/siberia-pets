import type { SharedAchievement } from './achievements';
import type { Species } from './catalog';
import type { PetStats, progressSummary } from './progress';

import { allRounderGoals } from './achievement-records';
import { PACK_LABELS } from './catalog';
import { formatPetDistance, formatPetTime } from './progress';

export const petRankingColumns = [
  { key: 'steps', label: 'Distance', icon: 'steps' },
  { key: 'activeMs', label: 'Active time', icon: 'active' },
  { key: 'balls', label: 'Balls caught', icon: 'balls' }
] as const;
export type PetRankingSort = (typeof petRankingColumns)[number]['key'];

export function formatPetScore(pet: PetStats, key: PetRankingSort) {
  if (key === 'steps') return formatPetDistance(pet.steps);
  if (key === 'activeMs') return formatPetTime(pet.activeMs);
  return pet.balls.toLocaleString('en-US');
}

export interface PetRankingEntry {
  label: string;
  name: string;
  pet: PetStats;
  species: Species;
}

export function rosterEntries(stats: readonly PetStats[], byId: ReadonlyMap<string, Species>) {
  // Number duplicates in spawn order so they keep their names as the ranking changes.
  const counts = new Map<string, number>();
  for (const pet of stats) counts.set(pet.species, (counts.get(pet.species) ?? 0) + 1);
  const seen = new Map<string, number>();
  const entries: PetRankingEntry[] = [];
  for (const pet of stats) {
    const species = byId.get(pet.species);
    if (!species) continue;
    const index = (seen.get(species.id) ?? 0) + 1;
    seen.set(species.id, index);
    const name = counts.get(species.id) === 1 ? species.name : `${species.name} #${index}`;
    const label =
      PACK_LABELS[species.pack] + (species.variant === 'default' ? '' : ` · ${species.variant}`);
    entries.push({ pet, species, name, label });
  }
  return entries;
}

export function rankPets(entries: readonly PetRankingEntry[], sort: PetRankingSort) {
  return [...entries].sort((a, b) => Math.floor(b.pet[sort]) - Math.floor(a.pet[sort]));
}

interface CompanionStats {
  lines?: number;
  pats: number;
  projects?: number;
  sessions?: number;
}

/** Match only personal goals with a current pet that reached the displayed score.
 * Team totals and records held by a former pet have no individual attribution. */
export function achievementCompanion(
  item: SharedAchievement,
  entries: readonly PetRankingEntry[],
  life?: Record<string, CompanionStats>
) {
  if (!item.value) return;
  return entries.find(({ pet }) => {
    const stats = life?.[pet.id];
    const scores: Partial<Record<SharedAchievement['badge'], number>> = {
      sign: pet.steps,
      crown: pet.balls,
      moon: pet.sleepMs,
      sun: pet.activeMs,
      heart: stats?.pats,
      gift: stats?.pats,
      ribbon: allRounderGoals(pet, stats?.pats ?? 0),
      keyboard: item.unit === 'edit' ? stats?.sessions : undefined,
      coffee: stats?.sessions,
      folder: stats?.projects,
      star: item.unit === 'line' ? stats?.lines : undefined
    };
    return (scores[item.badge] ?? 0) >= item.value;
  });
}

type Goal = ReturnType<typeof progressSummary>['achievements'][number];

function remaining({ goal, value }: Goal, unit: string) {
  const left = goal - value;
  return `${left.toLocaleString('en-US')}${value ? ' more' : ''} ${unit}${left === 1 ? '' : 's'}`;
}

export const petMilestones = {
  firstBall: {
    name: 'First catch',
    hint: () => 'Throw a ball for a pet to catch',
    completed: 'Caught your first ball'
  },
  steps: {
    name: 'On the move',
    hint: ({ goal, value }: Goal) =>
      `Let your pets walk ${formatPetDistance(goal - value)}${value ? ' more' : ''}`,
    completed: 'Walked 1 km together'
  },
  week: {
    name: 'A week together',
    hint: (goal: Goal) => `Spend ${remaining(goal, 'day')} together`,
    completed: 'Spent 7 days together'
  },
  balls: {
    name: 'Fetch champion',
    hint: (goal: Goal) => `Have your pets catch ${remaining(goal, 'ball')}`,
    completed: 'Caught 100 balls together'
  }
};
