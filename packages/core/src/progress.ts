import type { Species } from './catalog';
import type { Frame, step } from './engine/step';

export const STATS_REFRESH_MS = 5000;

export interface PetTotals {
  balls: number;
  joinedAt: number | null;
  steps: number;
}

export interface PetStats {
  activeMs: number;
  balls: number;
  id: string;
  joinedAt: number;
  sleepMs: number;
  species: string;
  steps: number;
}

type Pet = Pick<PetStats, 'id' | 'species'>;

export function isPetStats(value: unknown): value is PetStats {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<PetStats>;
  return (
    typeof item.id === 'string' &&
    typeof item.species === 'string' &&
    [item.joinedAt, item.steps, item.activeMs, item.sleepMs, item.balls].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
    ) &&
    Number.isSafeInteger(item.balls)
  );
}

function newStats(pet: Pet, now: number): PetStats {
  // Desktop clients have always used timestamp-counter IDs. UUIDs in older web drafts
  // have no creation date, so start their history on the first observation.
  const timestamp = /^(\d{13})-\d+$/.exec(pet.id);
  const joinedAt = timestamp ? Math.min(Number(timestamp[1]), now) : now;
  return {
    id: pet.id,
    species: pet.species,
    joinedAt,
    steps: 0,
    activeMs: 0,
    sleepMs: 0,
    balls: 0
  };
}

/** One tracker per scene, keyed by instance so two pets of the same species can progress separately. */
export class PetProgress {
  private records = new Map<string, PetStats>();
  private restored = false;

  sync(pets: readonly Pet[], now = Date.now()) {
    const next = new Map<string, PetStats>();
    for (const pet of pets) {
      const current = this.records.get(pet.id);
      next.set(pet.id, current?.species === pet.species ? current : newStats(pet, now));
    }
    this.records = next;
  }

  /** Merge a delayed storage read once, keeping movement since the scene mounted. */
  restore(saved: unknown) {
    if (this.restored || !Array.isArray(saved)) return;
    this.restored = true;
    this.applySnapshot(saved, true);
  }

  /** A later snapshot from another panel already includes the common history. */
  merge(saved: unknown) {
    if (this.restored && Array.isArray(saved)) this.applySnapshot(saved, false);
  }

  private applySnapshot(saved: unknown[], initial: boolean) {
    const seen = new Set<string>();
    for (const item of saved) {
      if (!isPetStats(item) || seen.has(item.id)) continue;
      const pet = this.records.get(item.id);
      if (!pet || pet.species !== item.species) continue;
      seen.add(item.id);
      pet.joinedAt = Math.min(pet.joinedAt, item.joinedAt);
      for (const field of ['steps', 'balls', 'activeMs', 'sleepMs'] as const) {
        pet[field] = initial ? pet[field] + item[field] : Math.max(pet[field], item[field]);
      }
    }
  }

  snapshot() {
    return Array.from(this.records.values(), (pet) => ({ ...pet }));
  }

  get(id: string): Readonly<PetStats> | undefined {
    return this.records.get(id);
  }

  /** Mirror the engine's time cap. Count a stride per half body length of ground travel. */
  record(
    before: Frame,
    result: ReturnType<typeof step>,
    species: Species,
    size: number,
    seconds: number
  ) {
    const pet = this.records.get(before.id);
    if (!pet || pet.species !== before.species || !Number.isFinite(seconds) || seconds <= 0) return;
    const elapsed = Math.min(0.1, seconds) * 1000;
    const state = species.behavior.states[before.state];
    if (state?.bodyMotion === 'sleep') pet.sleepMs += elapsed;
    else pet.activeMs += elapsed;
    if (result.caught) pet.balls++;
    if (
      size > 0 &&
      before.y === 0 &&
      (state?.motion === 'walk' ||
        state?.motion === 'chase' ||
        result.caught ||
        result.frame.state === species.behavior.chase)
    ) {
      const distance = Math.abs(result.frame.x - before.x);
      if (distance <= size / 2) pet.steps += (2 * distance) / size;
    }
  }
}

type Locale = 'en' | 'ru' | 'zh';
const distanceUnits = {
  en: { m: ' m', km: ' km' },
  ru: { m: ' м', km: ' км' },
  zh: { m: '米', km: '公里' }
};

/** Each full stride counts as one metre, including strides in older saves. */
export function formatPetDistance(steps: number, locale: Locale = 'en') {
  const metres = Math.floor(steps);
  const units = distanceUnits[locale];
  if (metres < 1000) return metres + units.m;
  const kilometres = Math.round(metres / 100) / 10;
  return kilometres.toLocaleString(locale) + units.km;
}

export function formatGoalProgress(
  { id, goal, value }: ReturnType<typeof progressSummary>['achievements'][number],
  locale: Locale = 'en'
) {
  return id === 'steps'
    ? `${formatPetDistance(value, locale)} / ${formatPetDistance(goal, locale)}`
    : `${value.toLocaleString(locale)} / ${goal.toLocaleString(locale)}`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const timeUnits = [
  { unit: 'year', ms: 365 * DAY, en: 'y', ru: ' г', zh: '年' },
  { unit: 'day', ms: DAY, en: 'd', ru: ' дн', zh: '天' },
  { unit: 'hour', ms: HOUR, en: 'h', ru: ' ч', zh: '小时' },
  { unit: 'minute', ms: MINUTE, en: 'm', ru: ' мин', zh: '分' }
] as const;

export function formatPetTime(ms: number, locale: Locale = 'en') {
  const index = timeUnits.findIndex((unit) => ms >= unit.ms);
  if (index < 0) return (ms > 0 ? '<1' : '0') + timeUnits.at(-1)![locale];
  const main = timeUnits[index];
  const next = timeUnits.at(index + 1);
  const value = Math.floor(ms / main.ms) + main[locale];
  if (!next) return value;
  const remainder = Math.floor((ms % main.ms) / next.ms);
  return remainder ? `${value} ${remainder}${next[locale]}` : value;
}

export function formatTimeTogether(ms: number, locale: Locale = 'en') {
  const unit = timeUnits.find((item) => ms >= item.ms);
  if (!unit) {
    if (locale === 'ru') return 'Вместе меньше минуты';
    if (locale === 'zh') return '相伴不到 1 分钟';
    return 'Together for less than a minute';
  }
  const duration = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: unit.unit,
    unitDisplay: 'long'
  }).format(Math.floor(ms / unit.ms));
  if (locale === 'ru') return `${duration} вместе`;
  if (locale === 'zh') return `相伴 ${duration}`;
  return `Together for ${duration}`;
}

/** Milestones work with either one pet or the combined totals of a collection. */
export function progressSummary(stats: Readonly<PetTotals>, now = Date.now()) {
  const togetherMs = Math.max(0, now - (stats.joinedAt ?? now));
  const days = Math.floor(togetherMs / DAY);
  const milestones = [
    { id: 'firstBall', value: stats.balls, goal: 1 },
    { id: 'steps', value: Math.floor(stats.steps), goal: 1000 },
    { id: 'week', value: days, goal: 7 },
    { id: 'balls', value: stats.balls, goal: 100 }
  ] as const;
  return {
    days,
    togetherMs,
    achievements: milestones.map((item) => ({
      ...item,
      value: Math.min(item.value, item.goal),
      unlocked: item.value >= item.goal
    }))
  };
}
