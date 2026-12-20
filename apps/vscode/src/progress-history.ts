import type { AchievementRecords, PetStats, PetTotals } from '@siberia-pets/core';

import {
  combineAchievementRecords,
  emptyAchievementRecords,
  isAchievementRecords,
  isPetStats,
  petAchievementRecords,
  PetProgress
} from '@siberia-pets/core';

import type { EditorActivity } from './editor-activity';
import type { JournalEntry } from './pet-journal';
import type { Pet, SceneReport } from './protocol';

import {
  describeJournal,
  mergeJournal,
  recordEdit,
  recordScene,
  restoreJournal
} from './pet-journal';

interface History {
  archived: PetTotals;
  journal: Record<string, JournalEntry>;
  records: AchievementRecords;
  stats: PetStats[];
}

const empty: PetTotals = { steps: 0, balls: 0, joinedAt: null };

function readHistory(value: unknown): History {
  // Older installations stored just an array of pet records under the same key.
  const saved = (Array.isArray(value) ? { stats: value } : value) as Partial<History> | null;
  const archived = saved?.archived;
  const valid =
    archived &&
    Number.isFinite(archived.steps) &&
    archived.steps >= 0 &&
    Number.isSafeInteger(archived.balls) &&
    archived.balls >= 0 &&
    (archived.joinedAt === null || (Number.isFinite(archived.joinedAt) && archived.joinedAt >= 0));
  const unique = new Map<string, PetStats>();
  if (Array.isArray(saved?.stats)) {
    for (const pet of saved.stats) {
      if (isPetStats(pet) && !unique.has(pet.id)) unique.set(pet.id, pet);
    }
  }
  const records = emptyAchievementRecords();
  records.work = { projects: 0, sessions: 0, actions: 0 };
  return {
    archived: valid ? archived : empty,
    records: isAchievementRecords(saved?.records)
      ? combineAchievementRecords(records, saved.records, 'overlap')
      : records,
    stats: [...unique.values()],
    journal: Object.fromEntries(
      Array.from(unique.keys(), (id) => [id, restoreJournal(saved?.journal?.[id])])
    )
  };
}

function earliest(a: number | null, b: number | null) {
  if (a === null) return b;
  return b === null ? a : Math.min(a, b);
}

function journalFor(history: History, pet: Pet) {
  const known = history.stats.some((saved) => saved.id === pet.id && saved.species === pet.species);
  return known ? history.journal[pet.id] : restoreJournal();
}

function summarize(history: History, exclude?: ReadonlyMap<string, string>) {
  const totals = { ...history.archived };
  let records = history.records;
  for (const pet of history.stats) {
    if (exclude?.get(pet.id) === pet.species) continue;
    // A partial stride belongs to one pet and cannot finish another pet's step.
    totals.steps += Math.floor(pet.steps);
    totals.balls += pet.balls;
    totals.joinedAt = earliest(totals.joinedAt, pet.joinedAt);
    const journal = history.journal[pet.id];
    const personal = petAchievementRecords(pet, journal, {
      projects: journal.projects.length,
      sessions: journal.sessions,
      actions: journal.lines
    });
    records = combineAchievementRecords(records, personal, 'distinct');
  }
  return { totals, records };
}

/** Keep individual records only for the current pets. Their contributions remain live until removal. */
export class ProgressHistory {
  readonly current = new PetProgress();
  private archived: PetTotals;
  private archivedRecords: AchievementRecords;
  private readonly journal = new Map<string, JournalEntry>();

  constructor(pets: Pet[], value: unknown) {
    const saved = readHistory(value);
    this.current.sync(pets);
    this.current.restore(saved.stats);
    for (const pet of pets) this.journal.set(pet.id, journalFor(saved, pet));
    const archive = summarize(saved, new Map(pets.map((pet) => [pet.id, pet.species])));
    this.archived = archive.totals;
    this.archivedRecords = archive.records;
  }

  sync(pets: Pet[], value: unknown) {
    const saved = readHistory(value);
    const active = new Map(pets.map((pet) => [pet.id, pet.species]));
    // Merge the last checkpoint before pruning. Another editor may have archived the
    // same removal already, so compare both histories against the same roster.
    this.current.merge(saved.stats);
    for (const { id, species } of saved.stats) {
      const current = this.journal.get(id);
      if (current && this.current.get(id)?.species === species)
        mergeJournal(current, saved.journal[id]);
    }
    const local = summarize(this.snapshot(), active);
    const remote = summarize(saved, active);
    for (const id of this.journal.keys()) {
      if (active.get(id) !== this.current.get(id)?.species) this.journal.delete(id);
    }
    for (const pet of pets) {
      if (!this.journal.has(pet.id)) this.journal.set(pet.id, journalFor(saved, pet));
    }
    this.archived = {
      steps: Math.max(local.totals.steps, remote.totals.steps),
      balls: Math.max(local.totals.balls, remote.totals.balls),
      joinedAt: earliest(local.totals.joinedAt, remote.totals.joinedAt)
    };
    this.archivedRecords = combineAchievementRecords(local.records, remote.records, 'overlap');
    this.current.sync(pets);
    this.current.merge(saved.stats);
  }

  record(report: SceneReport) {
    // Deltas against the last accepted snapshot exclude pre-upgrade activity and repeated reports.
    for (const pet of report.stats) {
      const before = this.current.get(pet.id);
      const entry = this.journal.get(pet.id);
      if (entry && before?.species === pet.species) recordScene(entry, before, pet, report);
    }
    this.current.merge(report.stats);
  }

  pat(id: string) {
    const entry = this.journal.get(id);
    if (!entry) return false;
    entry.pats++;
    return true;
  }

  edit(edit: EditorActivity, now = Date.now()) {
    for (const entry of this.journal.values()) recordEdit(entry, edit, now);
  }

  snapshot(): History {
    return {
      archived: this.archived,
      records: this.archivedRecords,
      stats: this.current.snapshot(),
      journal: Object.fromEntries(this.journal)
    };
  }

  statistics() {
    const history = this.snapshot();
    const life = Object.fromEntries(
      Array.from(this.journal, ([id, entry]) => [id, describeJournal(entry)])
    );
    return { stats: history.stats, ...summarize(history), life };
  }
}
