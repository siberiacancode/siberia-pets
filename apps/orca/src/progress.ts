import type { PetHistorySnapshot } from '@siberia-pets/core';

import { isAchievementRecords, isPetStats, PetHistory, sameRoster } from '@siberia-pets/core';

import type { Pet } from './pets-store';

const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
const record = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

function isHistory(saved: unknown): saved is PetHistorySnapshot {
  if (!record(saved) || !Array.isArray(saved.pets)) return false;
  if (saved.records !== undefined && !isAchievementRecords(saved.records)) return false;
  const { pets, archived } = saved;
  if (
    archived !== undefined &&
    (!record(archived) ||
      !count(archived.steps) ||
      !count(archived.balls) ||
      !count(archived.joinedAt))
  )
    return false;
  const seen = new Set<string>();
  for (const pet of pets) {
    if (!isPetStats(pet) || seen.has(pet.id)) return false;
    seen.add(pet.id);
    if (!('journal' in pet)) continue;
    const { journal } = pet;
    if (
      !record(journal) ||
      !count(journal.pats) ||
      !record(journal.scenes) ||
      !Object.values(journal.scenes).every(
        (ms) => typeof ms === 'number' && Number.isFinite(ms) && ms >= 0
      )
    )
      return false;
  }
  return true;
}

type Save = (key: 'pets' | 'petStats', value: Pet[] | PetHistorySnapshot) => Promise<void>;

/** Write the roster first. A failed removal must never discard that pet's saved counters. */
export class Progress extends PetHistory {
  private writable = false;
  private nextRoster?: Pet[];
  private previous?: string;
  private saving = false;
  private pending = false;

  constructor(private readonly save: Save) {
    super();
  }

  open(roster: Pet[]) {
    this.sync(roster);
    this.writable = true;
  }

  restore(value: unknown) {
    if (!this.roster || this.previous !== undefined) return;
    // Earlier versions stored only an array of pet records under this key.
    const history: unknown = Array.isArray(value) ? { pets: value } : (value ?? { pets: [] });
    if (!isHistory(history)) return;
    this.previous = JSON.stringify(history);
    this.sync(this.roster, history);
    if (!sameRoster(this.roster, history.pets)) void this.flush();
  }

  change(roster: Pet[]) {
    this.sync(roster);
    this.nextRoster = roster;
    void this.flush();
  }

  async flush() {
    if (!this.writable) return;
    if (this.saving) {
      this.pending = true;
      return;
    }
    this.saving = true;
    try {
      if (this.nextRoster) {
        const roster = this.nextRoster;
        this.nextRoster = undefined;
        try {
          await this.save('pets', roster);
        } catch {
          this.writable = false;
          return;
        }
      }
      if (this.pending || this.previous === undefined) return;
      const snapshot = this.snapshot();
      const serialized = JSON.stringify(snapshot);
      if (serialized === this.previous) return;
      await this.save('petStats', snapshot);
      this.previous = serialized;
    } catch {
      // Retry the latest snapshot on the next checkpoint.
    } finally {
      this.saving = false;
      if (this.pending) {
        this.pending = false;
        void this.flush();
      }
    }
  }
}
