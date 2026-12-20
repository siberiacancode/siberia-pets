import type { PetStats } from './progress';

import { sceneDefinitions } from './scenes';

/** Personal bests and distinct counts, without keeping the identities of past pets. */
export interface AchievementRecords {
  activeMs: number;
  allRounder: number;
  catchers: number;
  catches: number;
  explorer: number;
  friends: number;
  homeMs: number;
  pats: number;
  places: string[];
  sleepMs: number;
  walk: number;
  work?: { projects: number; sessions: number; actions: number };
}

export function emptyAchievementRecords(): AchievementRecords {
  return {
    walk: 0,
    catches: 0,
    catchers: 0,
    friends: 0,
    pats: 0,
    allRounder: 0,
    activeMs: 0,
    sleepMs: 0,
    explorer: 0,
    homeMs: 0,
    places: []
  };
}

const locations = sceneDefinitions.map(({ id }) => id).filter((id) => id !== 'none');

export function allRounderGoals(pet: PetStats, pats: number) {
  return Number(pet.steps >= 5000) + Number(pet.balls >= 20) + Number(pats >= 20);
}

export function petAchievementRecords(
  pet: PetStats,
  journal?: { pats: number; scenes: Record<string, number> },
  work?: AchievementRecords['work']
): AchievementRecords {
  const pats = journal?.pats ?? 0;
  const places: string[] = [];
  let homeMs = 0;
  for (const id of locations) {
    const ms = journal?.scenes[id] ?? 0;
    if (ms >= 60_000) places.push(id);
    homeMs = Math.max(homeMs, ms);
  }
  return {
    walk: Math.floor(pet.steps),
    catches: pet.balls,
    catchers: Number(pet.balls > 0),
    friends: Number(pats > 0),
    pats,
    allRounder: allRounderGoals(pet, pats),
    activeMs: pet.activeMs,
    sleepMs: pet.sleepMs,
    explorer: places.length,
    homeMs,
    places,
    ...(work && { work })
  };
}

/** Only disjoint groups add distinct pets. Checkpoints from two clients can overlap. */
export function combineAchievementRecords(
  a: AchievementRecords,
  b: AchievementRecords,
  groups: 'distinct' | 'overlap'
): AchievementRecords {
  const count = groups === 'distinct' ? (x: number, y: number) => x + y : Math.max;
  const result: AchievementRecords = {
    walk: Math.max(a.walk, b.walk),
    catches: Math.max(a.catches, b.catches),
    catchers: count(a.catchers, b.catchers),
    friends: count(a.friends, b.friends),
    pats: Math.max(a.pats, b.pats),
    allRounder: Math.max(a.allRounder, b.allRounder),
    activeMs: Math.max(a.activeMs, b.activeMs),
    sleepMs: Math.max(a.sleepMs, b.sleepMs),
    explorer: Math.max(a.explorer, b.explorer),
    homeMs: Math.max(a.homeMs, b.homeMs),
    places: locations.filter((id) => a.places.includes(id) || b.places.includes(id))
  };
  if (a.work || b.work) {
    result.work = {
      projects: Math.max(a.work?.projects ?? 0, b.work?.projects ?? 0),
      sessions: Math.max(a.work?.sessions ?? 0, b.work?.sessions ?? 0),
      actions: Math.max(a.work?.actions ?? 0, b.work?.actions ?? 0)
    };
  }
  return result;
}

const count = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const time = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

export function isAchievementRecords(value: unknown): value is AchievementRecords {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Omit<AchievementRecords, 'work'>> & {
    work?: AchievementRecords['work'] | null;
  };
  return (
    [item.walk, item.catches, item.catchers, item.friends, item.pats, item.explorer].every(count) &&
    typeof item.allRounder === 'number' &&
    count(item.allRounder) &&
    item.allRounder <= 3 &&
    time(item.activeMs) &&
    time(item.sleepMs) &&
    time(item.homeMs) &&
    Array.isArray(item.places) &&
    item.places.every((id) => typeof id === 'string') &&
    (item.work === undefined ||
      [item.work?.projects, item.work?.sessions, item.work?.actions].every(count))
  );
}
