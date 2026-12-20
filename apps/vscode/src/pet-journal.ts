import type { PetStats } from '@siberia-pets/core';

import { sceneDefinitions } from '@siberia-pets/core';

import type { EditorActivity } from './editor-activity';
import type { PetLife, SceneReport } from './protocol';

import { languageName } from './editor-activity';

type Counts = Record<string, number>;

const SESSION_BREAK = 30 * 60_000;
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const mostUsed = (counts: Counts) =>
  Object.keys(counts).reduce<string | undefined>(
    (best, key) => (!best || counts[key] > counts[best] ? key : best),
    undefined
  );

function newEntry() {
  return {
    pats: 0,
    sessions: 0,
    lastEdit: 0,
    lines: 0,
    scenes: {} as Counts,
    languages: {} as Counts,
    projects: [] as string[]
  };
}
export type JournalEntry = ReturnType<typeof newEntry>;

/** Reconcile a checkpoint from another window without counting shared totals twice. */
export function mergeJournal(entry: JournalEntry, saved?: Partial<JournalEntry>) {
  if (!saved) return;
  for (const key of ['pats', 'sessions', 'lastEdit', 'lines'] as const) {
    entry[key] = Math.max(entry[key], count(saved[key]));
  }
  for (const key of ['scenes', 'languages'] as const) {
    for (const [id, n] of Object.entries(saved[key] ?? {})) {
      if (count(n) && !Object.hasOwn(Object.prototype, id))
        entry[key][id] = Math.max(entry[key][id] ?? 0, n);
    }
  }
  if (Array.isArray(saved.projects))
    entry.projects = [
      ...new Set([
        ...entry.projects,
        ...saved.projects.filter((id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id))
      ])
    ];
}

export function recordScene(
  entry: JournalEntry,
  before: Readonly<PetStats>,
  next: PetStats,
  report: SceneReport
) {
  const ms =
    Math.max(0, next.activeMs - before.activeMs) + Math.max(0, next.sleepMs - before.sleepMs);
  const scene = report.scene;
  if (ms && scene && scene !== 'none' && sceneDefinitions.some((s) => s.id === scene))
    entry.scenes[scene] = (entry.scenes[scene] ?? 0) + ms;
}

export function recordEdit(entry: JournalEntry, edit: EditorActivity, now: number) {
  if (!entry.lastEdit || now - entry.lastEdit >= SESSION_BREAK) entry.sessions++;
  entry.lastEdit = now;
  const { project, language, lines } = edit;
  if (project && !entry.projects.includes(project)) entry.projects.push(project);
  if (language) entry.languages[language] = (entry.languages[language] ?? 0) + 1;
  entry.lines += lines;
}

export function describeJournal(entry: JournalEntry): PetLife {
  const scene = mostUsed(entry.scenes);
  const language = mostUsed(entry.languages);
  return {
    pats: entry.pats,
    favoriteScene: sceneDefinitions.find((s) => s.id === scene)?.name,
    projects: entry.projects.length,
    sessions: entry.sessions,
    favoriteLanguage: language && languageName(language),
    lines: entry.lines
  };
}

export function restoreJournal(saved?: JournalEntry) {
  const entry = newEntry();
  mergeJournal(entry, saved);
  return entry;
}
