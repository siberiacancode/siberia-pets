/// <reference types="node" />

import type {
  PluginHookContext,
  PluginServerContext,
  PluginSettings
} from '@getpaseo/plugin/server';

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { z } from 'zod';

import type { PetWork } from '../shared/ai-stats';
import type { preferences, Settings } from '../shared/preferences';

import { aiStats, workRecords } from '../shared/ai-stats';

const SESSION_BREAK = 30 * 60_000;
// Some project IDs contain paths. Keep only opaque lookup keys on the daemon.
const key = (...parts: string[]) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('base64url').slice(0, 22);
const id = z.string().regex(/^[\w-]{22}$/);
const count = z.number().int().nonnegative();
// A provider may expose a local file or a URL in place of a model identifier.
const modelName = z
  .string()
  .max(160)
  .regex(/^[a-z0-9][\w .:+()-]*(?:\/[a-z0-9][\w .:+()-]*)*$/i);
const profile = z.object({
  completed: count,
  sessions: count,
  lastCompleted: count,
  projects: z.array(id),
  models: z.record(modelName, count)
});
const history = z.object({
  pets: z.record(id, profile),
  records: workRecords.event.default({ projects: 0, sessions: 0, actions: 0 }),
  pending: z.record(id, z.object({ turn: id.nullable(), pets: z.array(id) })),
  recent: z.array(id)
});
type History = z.infer<typeof history>;

function summary(work?: z.infer<typeof profile>): PetWork {
  const favoriteModel = Object.entries(work?.models ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    projects: work?.projects.length ?? 0,
    sessions: work?.sessions ?? 0,
    completed: work?.completed ?? 0,
    ...(favoriteModel && { favoriteModel })
  };
}

function openHistory() {
  const directory = join(process.env.PASEO_HOME || join(homedir(), '.paseo'), 'paseo-pets');
  // The old host totals have no pet identities and cannot be attributed retroactively.
  const file = join(directory, 'pet-work.json');
  const temp = `${file}.${process.pid}.tmp`;
  let state: History = history.parse({ pets: {}, pending: {}, recent: [] });
  let writable = true;
  const unavailable = () => {
    writable = false;
    console.warn('Paseo Pets work history is available in memory only.');
  };
  function save() {
    if (!writable) return;
    try {
      writeFileSync(temp, JSON.stringify(state), { mode: 0o600 });
      renameSync(temp, file);
    } catch {
      unavailable();
    }
  }
  try {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    state = history.parse(JSON.parse(readFileSync(file, 'utf8')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') unavailable();
  }
  return { state, save };
}

async function projectFor(workspaceId: string | null, { paseo }: PluginHookContext) {
  if (!workspaceId) return;
  const workspace = await paseo.workspaces.ref(workspaceId).refresh();
  return workspace?.projectId ? key(workspace.projectId) : undefined;
}

async function modelFor(agentId: string, turnId: string | null, { paseo }: PluginHookContext) {
  const snapshot = await paseo.agents.ref(agentId).refresh();
  const current = snapshot?.agent.activeTurn?.turnId;
  if (current && current !== turnId) return;
  return modelName.safeParse(snapshot?.agent.model?.trim()).data;
}

export function registerAiStats(
  server: PluginServerContext,
  settings: PluginSettings<typeof preferences.schema>
) {
  const { state, save } = openHistory();
  const { pets, pending, recent, records } = state;
  const subscribers = new Set<() => void>();
  let roster = new Map<string, string>();
  let stopped = false;

  // One request can include every pet. Keep each best individual result, even after removal.
  function recordBests(work: z.infer<typeof profile>) {
    records.projects = Math.max(records.projects, work.projects.length);
    records.sessions = Math.max(records.sessions, work.sessions);
    records.actions = Math.max(records.actions, work.completed);
  }
  // Recover records from older profiles before the first roster sync prunes missing pets.
  for (const work of Object.values(pets)) recordBests(work);

  function publish() {
    if (stopped) return;
    save();
    for (const update of subscribers) update();
  }

  function sync(active: Settings['pets']) {
    roster = new Map(active.map((pet) => [pet.id, key(pet.id, pet.species)]));
    const keep = new Set(roster.values());
    let changed = false;
    for (const pet of Object.keys(pets)) {
      if (keep.has(pet)) continue;
      delete pets[pet];
      changed = true;
    }
    for (const [owner, entry] of Object.entries(pending)) {
      const remaining = entry.pets.filter((pet) => keep.has(pet));
      if (remaining.length === entry.pets.length) continue;
      changed = true;
      if (remaining.length) entry.pets = remaining;
      else delete pending[owner];
    }
    if (changed) publish();
  }

  // A settings change may arrive while the initial document is still loading.
  let updated = false;
  const unsubscribe = settings.subscribe((doc) => {
    if (doc.status !== 'ready') return;
    updated = true;
    sync(doc.values.pets);
  });
  const ready = settings
    .read()
    .then((doc) => {
      if (!updated && !stopped && doc.status === 'ready') sync(doc.values.pets);
    })
    .catch(() => {
      console.warn('Paseo Pets could not load the roster for work history.');
    });

  function subscribe(signal: AbortSignal, send: () => Promise<void>) {
    const update = () => {
      void send().catch(() => subscribers.delete(update));
    };
    void ready.then(() => {
      if (signal.aborted || stopped) return;
      subscribers.add(update);
      signal.addEventListener('abort', () => subscribers.delete(update), { once: true });
      update();
    });
  }

  server.handle(aiStats, ({ petId }, { push, signal }) =>
    subscribe(signal, () => {
      const pet = roster.get(petId);
      return push(summary(pet ? pets[pet] : undefined));
    })
  );
  server.handle(workRecords, (_, { push, signal }) =>
    subscribe(signal, () => push({ ...records }))
  );

  const before = server.addHook('agent.turn.before', async ({ agent, turnId }) => {
    if (agent.background) return;
    await ready;
    if (stopped || !roster.size) return;
    const owner = key(agent.id);
    const turn = turnId ? key(agent.id, turnId) : null;
    if (
      (Object.hasOwn(pending, owner) && pending[owner].turn === turn) ||
      (turn && recent.includes(turn))
    )
      return;
    if (turn) {
      recent.push(turn);
      if (recent.length > 1024) recent.shift();
    }
    // Snapshot the participants. A pet arriving mid-turn starts with the next request.
    pending[owner] = { turn, pets: [...roster.values()] };
    save();
  });

  const after = server.addHook('agent.turn.after', async ({ agent, turnId, outcome }, context) => {
    if (agent.background) return;
    await ready;
    const owner = key(agent.id);
    if (stopped || !Object.hasOwn(pending, owner)) return;
    const entry = pending[owner];
    if (turnId && entry.turn && entry.turn !== key(agent.id, turnId)) return;
    delete pending[owner];
    if (outcome.kind !== 'completed') {
      save();
      return;
    }
    const now = Date.now();
    const participants = entry.pets.map((pet) => {
      const work = (pets[pet] ??= {
        completed: 0,
        sessions: 0,
        lastCompleted: 0,
        projects: [],
        models: {}
      });
      if (!work.completed || now - work.lastCompleted >= SESSION_BREAK) work.sessions++;
      work.completed++;
      work.lastCompleted = now;
      recordBests(work);
      return work;
    });
    publish();
    // Metadata is optional. Never read a conversation, and never lose a completion if lookup fails.
    const [project, model] = await Promise.all([
      projectFor(agent.workspaceId, context).catch(() => undefined),
      modelFor(agent.id, turnId, context).catch(() => undefined)
    ]);
    if (!project && !model) return;
    for (const work of participants) {
      if (project && !work.projects.includes(project)) {
        work.projects.push(project);
        recordBests(work);
      }
      if (model)
        work.models[model] = (Object.hasOwn(work.models, model) ? work.models[model] : 0) + 1;
    }
    publish();
  });

  return () => {
    stopped = true;
    void unsubscribe();
    void before();
    void after();
    subscribers.clear();
  };
}
