import type { AchievementRecords } from './achievement-records';
import type { Species } from './catalog';
import type { Frame, step } from './engine/step';
import type { PetStats, PetTotals } from './progress';

import {
  combineAchievementRecords,
  emptyAchievementRecords,
  petAchievementRecords
} from './achievement-records';
import { PetProgress } from './progress';
import { sceneDefinitions } from './scenes';

type Pet = Pick<PetStats, 'id' | 'species'>;
interface Journal {
  pats: number;
  scenes: Record<string, number>;
}

export interface PetHistorySnapshot {
  archived?: PetTotals & { joinedAt: number };
  pets: (PetStats & { journal?: Journal })[];
  records?: AchievementRecords;
}

const empty: PetTotals = { steps: 0, balls: 0, joinedAt: null };
const earliest = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : Math.min(a, b);
export const sameRoster = (a: readonly Pet[], b: readonly Pet[]) =>
  a.length === b.length && a.every((pet, i) => pet.id === b[i].id && pet.species === b[i].species);

function sum(pets: PetStats[], archived = empty) {
  const totals = { ...archived };
  for (const pet of pets) {
    // A fractional stride belongs to one pet and cannot finish another pet's step.
    totals.steps += Math.floor(pet.steps);
    totals.balls += pet.balls;
    totals.joinedAt = earliest(totals.joinedAt, pet.joinedAt);
  }
  return totals;
}

function favoriteScene(journal?: Journal) {
  let longest = 0;
  let favorite;
  for (const { id, name } of sceneDefinitions) {
    const ms = journal?.scenes[id] ?? 0;
    if (id !== 'none' && ms > longest) {
      favorite = name;
      longest = ms;
    }
  }
  return favorite;
}

function addPet(records: AchievementRecords, pet: PetStats, journal?: Journal) {
  return combineAchievementRecords(records, petAchievementRecords(pet, journal), 'distinct');
}

/** The roster and its history arrive independently, often after the scene has started moving. */
export class PetHistory {
  readonly tracker = new PetProgress();
  protected roster?: readonly Pet[];
  private hydrated = false;
  private archived = empty;
  private archivedRecords = emptyAchievementRecords();
  private journal = new Map<string, Journal>();

  sync(roster: readonly Pet[], saved?: PetHistorySnapshot) {
    const changed = !this.roster || !sameRoster(this.roster, roster);
    if (changed) {
      this.roster = roster;
      // Include newer host counters before discarding the departing pets' individual records.
      if (saved && this.hydrated) this.tracker.merge(saved.pets);
      const active = new Map(roster.map((pet) => [pet.id, pet.species]));
      const removed = this.tracker.snapshot().filter((pet) => active.get(pet.id) !== pet.species);
      for (const pet of removed) {
        const latest = saved?.pets.find((p) => p.id === pet.id && p.species === pet.species);
        if (latest?.journal && this.hydrated) this.mergeJournal(pet.id, latest.journal);
        this.archivedRecords = addPet(this.archivedRecords, pet, this.journal.get(pet.id));
        this.journal.delete(pet.id);
      }
      this.archived = sum(removed, this.archived);
      this.tracker.sync(roster);
    }
    if (!saved) return changed;

    // Add early interactions to the first checkpoint only. Later checkpoints overlap our own.
    const merge = this.hydrated ? Math.max : (a: number, b: number) => a + b;
    if (this.hydrated) {
      this.tracker.merge(saved.pets);
    } else {
      this.tracker.restore(saved.pets);
    }
    // A newer progress document can arrive before its roster. Wait for them to agree
    // before comparing archives so a pet cannot count as both live and removed.
    if (!this.hydrated || sameRoster(roster, saved.pets)) {
      const departed = saved.pets.filter(
        (pet) => this.tracker.get(pet.id)?.species !== pet.species
      );
      const archived = sum(departed, saved.archived);
      this.archived = {
        steps: merge(this.archived.steps, archived.steps),
        balls: merge(this.archived.balls, archived.balls),
        joinedAt: earliest(this.archived.joinedAt, archived.joinedAt)
      };
      // Departures before the first read can also be present in the last live snapshot.
      // A repeated catch or pat from the same pet must never count as a second companion.
      if (departed.length > 0) {
        const previous = departed.reduce(
          (records, pet) => addPet(records, pet, pet.journal),
          emptyAchievementRecords()
        );
        this.archivedRecords = combineAchievementRecords(this.archivedRecords, previous, 'overlap');
      }
      if (saved.records)
        this.archivedRecords = combineAchievementRecords(
          this.archivedRecords,
          saved.records,
          this.hydrated ? 'overlap' : 'distinct'
        );
    }
    for (const { id, species, journal } of saved.pets) {
      if (!journal || this.tracker.get(id)?.species !== species) continue;
      this.mergeJournal(id, journal, merge);
    }
    this.hydrated = true;
    return changed;
  }

  private mergeJournal(
    id: string,
    journal: Journal,
    merge: (a: number, b: number) => number = Math.max
  ) {
    const entry = this.entry(id);
    entry.pats = merge(entry.pats, journal.pats);
    for (const scene of sceneDefinitions) {
      const ms = journal.scenes[scene.id];
      if (ms) entry.scenes[scene.id] = merge(entry.scenes[scene.id] ?? 0, ms);
    }
  }

  private entry(id: string) {
    let entry = this.journal.get(id);
    if (!entry) {
      entry = { pats: 0, scenes: {} };
      this.journal.set(id, entry);
    }
    return entry;
  }

  pat(id: string) {
    if (this.tracker.get(id)) this.entry(id).pats++;
  }

  record(
    before: Frame,
    next: ReturnType<typeof step>,
    species: Species,
    size: number,
    seconds: number,
    scene: string
  ) {
    const pet = this.tracker.get(before.id);
    if (!pet) return;
    const elapsed = pet.activeMs + pet.sleepMs;
    this.tracker.record(before, next, species, size, seconds);
    const ms = pet.activeMs + pet.sleepMs - elapsed;
    if (ms > 0 && scene !== 'none') {
      const { scenes } = this.entry(pet.id);
      scenes[scene] = (scenes[scene] ?? 0) + ms;
    }
  }

  statistics() {
    const stats = this.tracker.snapshot();
    const life = Object.fromEntries(
      stats.map(({ id }) => {
        const entry = this.journal.get(id);
        return [id, { pats: entry?.pats ?? 0, favoriteScene: favoriteScene(entry) }];
      })
    );
    const records = stats.reduce(
      (previous, pet) => addPet(previous, pet, this.journal.get(pet.id)),
      this.archivedRecords
    );
    return { stats, totals: sum(stats, this.archived), life, records };
  }

  snapshot(): PetHistorySnapshot {
    const pets = this.tracker.snapshot().map((pet) => {
      const entry = this.journal.get(pet.id);
      return entry ? { ...pet, journal: { pats: entry.pats, scenes: { ...entry.scenes } } } : pet;
    });
    const { joinedAt, steps, balls } = this.archived;
    return joinedAt === null
      ? { pets }
      : { pets, archived: { joinedAt, steps, balls }, records: this.archivedRecords };
  }
}
