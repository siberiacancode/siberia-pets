import type { SettingsState } from '@getpaseo/plugin/client';

import { PetHistory, sameRoster } from '@siberia-pets/core';

import type { petProgressSettings, SavedProgress } from '../shared/pet-progress';
import type { Settings } from '../shared/preferences';

type ProgressDocument = SettingsState<typeof petProgressSettings.schema>;

export { sameRoster };

export class ProgressSession extends PetHistory {
  private doc?: ProgressDocument;
  private saving = false;
  private rosterChanged = false;

  update(roster: Settings['pets'] | undefined, doc: ProgressDocument) {
    this.doc = roster ? doc : undefined;
    if (!roster) return;
    if (this.sync(roster, doc.status === 'ready' ? doc.values : undefined))
      this.rosterChanged = true;
    this.flushRoster();
  }

  // Drop removed pets and persist new arrivals without waiting for the next checkpoint.
  private flushRoster() {
    const { doc, roster } = this;
    if (!this.rosterChanged || !roster || doc?.status !== 'ready' || doc.saving || this.saving)
      return;
    this.rosterChanged = false;
    if (!sameRoster(roster, doc.values.pets)) void this.flush();
  }

  async flush() {
    const doc = this.doc;
    if (this.saving || doc?.status !== 'ready' || doc.saving) return;
    const values = this.snapshot();
    if (JSON.stringify(doc.values) === JSON.stringify(values)) return;
    this.saving = true;
    try {
      if (!(await doc.save(values, doc.revision))) await doc.reload();
    } catch {
      // If the host disconnects during reload, keep counting and retry at the next checkpoint.
    } finally {
      this.saving = false;
      if (this.doc !== doc) this.flushRoster();
    }
  }
}

/** A read-only view for screens opened without a mounted sidebar. */
export function savedStatistics(roster: Settings['pets'], values: SavedProgress) {
  const session = new PetHistory();
  session.sync(roster, values);
  return session.statistics();
}
