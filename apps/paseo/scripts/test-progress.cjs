const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const process = require('node:process');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  });
  const result = {};
  vm.compileFunction(outputText, ['require', 'exports'])((id) => {
    if (id === '@siberia-pets/core') return load('../../packages/core/src/pet-history.ts');
    return id.startsWith('.') ? load(path.resolve(path.dirname(file), `${id}.ts`)) : require(id);
  }, result);
  return result;
}

// Use the plugin's actual server entry and wire schemas, with no live daemon or user data.
const contribute = load('src/index.server.ts').default;
const cat = { id: 'cat-one', species: 'animals:cat:ginger' };
const kitten = { ...cat, id: 'cat-two' };
const agent = { id: 'agent-a', workspaceId: 'private-workspace', title: 'secret title' };
const other = { ...agent, id: 'agent-b', workspaceId: 'other-space' };
const sensitive = /agent-a|agent-b|cat-one|cat-two|secret|private|other-space/;

async function start(pets) {
  const hooks = new Map();
  const docs = [];
  const controller = new AbortController();
  const events = new Map();
  const wire = [];
  let revision = 0;
  let changed;
  const subscriptions = new Map();
  const settings = () => ({ status: 'ready', revision: String(revision), values: { pets } });
  const stop = contribute({
    registerSettings({ id }) {
      docs.push(id);
      if (id === 'preferences')
        return {
          read: async () => settings(),
          subscribe(listener) {
            changed = listener;
            return () => {
              changed = undefined;
            };
          }
        };
    },
    addHook(name, fn) {
      hooks.set(name, fn);
      return () => hooks.delete(name);
    },
    handle(contract, handler) {
      subscriptions.set(contract.name, (input) =>
        handler(contract.input.parse(input), {
          signal: controller.signal,
          push: async (value) => {
            wire.push([contract.event, structuredClone(value)]);
            events.set(input.petId, value);
          }
        })
      );
    }
  });
  assert.deepEqual(docs, ['preferences', 'pet-progress']);
  await Promise.resolve();
  const context = {
    paseo: {
      agents: {
        ref: (id) => ({
          refresh: async () => ({ agent: { model: id === 'agent-a' ? 'model-x' : 'model-y' } })
        })
      },
      workspaces: {
        ref: (id) => ({
          refresh: async () => ({ projectId: id === 'other-space' ? '/private/b' : '/private/a' })
        })
      }
    }
  };
  const before = (turn, ctx = context) => hooks.get('agent.turn.before')(turn, ctx);
  const after = (turn, kind = 'completed', ctx = context) =>
    hooks.get('agent.turn.after')({ ...turn, outcome: { kind } }, ctx);
  return {
    listen: (pet) => subscriptions.get('pets.work')({ petId: pet.id }),
    listenRecords: () => subscriptions.get('pets.work-records')({}),
    records: () => events.get(undefined),
    before,
    after,
    stats: (pet) => events.get(pet.id),
    async roster(next) {
      pets = next;
      revision++;
      await changed(settings());
    },
    async turn(turn, kind, ctx) {
      await before(turn, ctx);
      await after(turn, kind, ctx);
    },
    async stop() {
      controller.abort();
      await stop();
      assert.equal(changed, undefined);
      assert.equal(hooks.size, 0);
      for (const [schema, value] of wire) {
        assert.deepEqual(value, schema.parse(value), 'only summary fields are sent');
        assert.doesNotMatch(JSON.stringify(value), sensitive);
      }
    }
  };
}

function temporaryHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'paseo-pets-'));
  const previous = process.env.PASEO_HOME;
  process.env.PASEO_HOME = home;
  t.after(() => {
    if (previous === undefined) delete process.env.PASEO_HOME;
    else process.env.PASEO_HOME = previous;
    fs.rmSync(home, { recursive: true, force: true });
  });
  return home;
}

test('Paseo credits the pets present for a turn, once across restarts', async (t) => {
  const home = temporaryHome(t);
  const file = path.join(home, 'paseo-pets/pet-work.json');
  const legacy = path.join(home, 'paseo-pets/ai-stats.json');
  fs.mkdirSync(path.dirname(file));
  const old = JSON.stringify({ counts: { completed: 999 }, favoriteModel: 'old-model' });
  fs.writeFileSync(legacy, old);
  let now = 1_000_000;
  t.mock.method(Date, 'now', () => now);
  const first = { agent, turnId: 'private-turn' };
  const session = await start([cat]);
  await session.before(first);
  await session.roster([cat, kitten]);
  await session.before(first);
  await session.stop();
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), sensitive);

  const resumed = await start([cat, kitten]);
  await resumed.listen(cat);
  await resumed.listen(kitten);
  await resumed.listenRecords();
  await resumed.after(first);
  await resumed.after(first);
  await resumed.turn(first);
  assert.deepEqual(resumed.stats(cat), {
    completed: 1,
    sessions: 1,
    projects: 1,
    favoriteModel: 'model-x'
  });
  assert.equal(resumed.stats(kitten).completed, 0, 'a pet cannot inherit an in-flight turn');

  now += 29 * 60_000;
  await resumed.turn({ agent: other, turnId: first.turnId });
  now += 30 * 60_000;
  await resumed.turn({
    agent: { ...other, workspaceId: 'private-worktree' },
    turnId: 'private-third'
  });
  const totals = { completed: 3, sessions: 2, projects: 2, favoriteModel: 'model-y' };
  assert.deepEqual(resumed.stats(cat), totals);
  assert.deepEqual(resumed.stats(kitten), { ...totals, completed: 2 });
  assert.deepEqual(resumed.records(), { projects: 2, sessions: 2, actions: 3 });
  await resumed.stop();

  const reloaded = await start([cat, kitten]);
  await reloaded.listen(cat);
  await reloaded.turn(first);
  assert.deepEqual(reloaded.stats(cat), totals);
  await reloaded.stop();
  assert.equal(fs.readFileSync(legacy, 'utf8'), old);
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), sensitive);
  if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600);
});

test('Paseo retains separate best work counts from legacy and removed pets', async (t) => {
  const home = temporaryHome(t);
  let now = 1_000_000;
  t.mock.method(Date, 'now', () => now);
  const legacy = await start([cat]);
  await legacy.turn({ agent, turnId: 'private-first' });
  await legacy.turn({ agent: other, turnId: 'private-second' });
  await legacy.stop();

  // Simulate an older history and a roster that changed while the plugin was stopped.
  const file = path.join(home, 'paseo-pets/pet-work.json');
  const state = JSON.parse(fs.readFileSync(file, 'utf8'));
  delete state.records;
  fs.writeFileSync(file, JSON.stringify(state));
  const session = await start([kitten]);
  await session.listenRecords();
  assert.deepEqual(session.records(), { projects: 2, sessions: 1, actions: 2 });
  for (let i = 0; i < 3; i++) {
    now += 30 * 60_000;
    await session.turn({ agent, turnId: `private-session-${i}` });
  }
  await session.roster([cat]);
  for (let i = 0; i < 4; i++) await session.turn({ agent, turnId: `private-request-${i}` });
  const best = { projects: 2, sessions: 3, actions: 4 };
  assert.deepEqual(session.records(), best);
  await session.roster([]);
  await session.stop();

  const empty = await start([]);
  await empty.listenRecords();
  assert.deepEqual(empty.records(), best);
  await empty.stop();
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /model-x|model-y|private|cat-one|cat-two/);
});

test('Paseo ignores unsuccessful and background turns and drops removed pet histories', async (t) => {
  const home = temporaryHome(t);
  const session = await start([cat, kitten]);
  await session.listen(cat);
  await session.listen(kitten);
  await session.after({ agent, turnId: 'unseen' });
  for (const kind of ['failed', 'canceled']) await session.turn({ agent, turnId: kind }, kind);
  await session.turn({ agent: { ...agent, background: true }, turnId: 'helper' });
  assert.equal(session.stats(cat).completed, 0);

  const ctx = {
    paseo: {
      agents: { ref: () => ({ refresh: async () => ({ agent: { model: '/private/model' } }) }) }
    }
  };
  await session.turn({ agent, turnId: 'private-first' }, 'completed', ctx);
  assert.equal(session.stats(cat).favoriteModel, undefined);
  assert.equal(session.stats(kitten).completed, 1);
  const pending = { agent, turnId: null };
  await session.before(pending, {});
  await session.roster([cat]);
  await session.after(pending, 'completed', {});
  assert.equal(session.stats(cat).completed, 2);
  assert.equal(session.stats(cat).projects, 0);
  assert.equal(session.stats(kitten).completed, 0);
  await session.stop();

  const reloaded = await start([cat, kitten]);
  await reloaded.listen(kitten);
  assert.equal(reloaded.stats(kitten).completed, 0);
  await reloaded.stop();
  assert.doesNotMatch(
    fs.readFileSync(path.join(home, 'paseo-pets/pet-work.json'), 'utf8'),
    sensitive
  );
});

test('Paseo pet progress restores once, keeps early catches and prunes the roster', async () => {
  const { ProgressSession } = load('src/client/progress-session.ts');
  const session = new ProgressSession();
  const pet = { id: 'a', species: 'dog' };
  const saved = { ...pet, joinedAt: 123, balls: 3, steps: 2, activeMs: 2000, sleepMs: 500 };
  const writes = [];
  const doc = {
    status: 'ready',
    values: { pets: [saved] },
    revision: 'v1',
    save: async (value, revision) => {
      assert.equal(revision, 'v1');
      writes.push(value.pets);
      return true;
    }
  };
  session.update(undefined, doc);
  await session.flush();
  session.update([pet], { status: 'loading' });
  session.tracker.record(
    { ...pet, state: 'walk', x: 0, y: 0 },
    { frame: { x: 10 }, caught: true },
    { behavior: { states: { walk: { motion: 'walk' } } } },
    20,
    0.1
  );
  await session.flush();
  assert.equal(writes.length, 0);
  session.update([pet], doc);
  session.update([pet], doc);
  await session.flush();
  assert.deepEqual(writes, [[{ ...saved, balls: 4, steps: 3, activeMs: 2100 }]]);
  const remote = { ...saved, balls: 11 };
  const roster = [pet];
  const newer = { ...doc, revision: 'v2', values: { pets: [remote] } };
  session.update(roster, newer);
  assert.deepEqual(session.tracker.snapshot(), [{ ...remote, steps: 3, activeMs: 2100 }]);
  session.update(roster, {
    ...newer,
    save: async () => false,
    reload: async () => {
      throw new Error('offline');
    }
  });
  await session.flush();
  assert.equal(session.tracker.get(pet.id).balls, 11);
  const empty = [];
  session.update(empty, { ...doc, saving: true });
  assert.equal(writes.length, 1);
  session.update(empty, doc);
  assert.deepEqual(writes.at(-1), []);
  assert.deepEqual(session.tracker.snapshot(), []);
  assert.deepEqual(session.statistics().totals, { steps: 3, balls: 11, joinedAt: 123 });
});

test('Paseo pet profiles merge early interactions once and track elapsed time per scene', async () => {
  const { ProgressSession, savedStatistics } = load('src/client/progress-session.ts');
  const { schema } = load('src/shared/pet-progress.ts').petProgressSettings;
  const session = new ProgressSession();
  const pet = { id: 'a', species: 'dog' };
  const roster = [pet];
  const saved = { ...pet, joinedAt: 123, balls: 3, steps: 2, activeMs: 2000, sleepMs: 500 };
  const legacy = schema.parse({ pets: [saved] });
  assert.deepEqual(savedStatistics(roster, legacy).life.a, { pats: 0, favoriteScene: undefined });
  const journal = { pats: 4, scenes: { desert: 60 } };
  const values = schema.parse({ pets: [{ ...saved, journal }] });
  const writes = [];
  const doc = {
    status: 'ready',
    values,
    save: async (value) => {
      writes.push(schema.parse(value));
      return true;
    }
  };
  session.update(roster, { status: 'loading' });
  const record = (scene, seconds) =>
    session.record(
      { ...pet, state: 'sleep' },
      { frame: {} },
      { behavior: { states: { sleep: { bodyMotion: 'sleep' } } } },
      20,
      seconds,
      scene
    );
  session.pat(pet.id);
  record('sakura-forest', 3);
  session.update(roster, doc);
  session.update(roster, doc);
  assert.deepEqual(session.statistics().life.a, { pats: 5, favoriteScene: 'Sakura Forest' });
  record('desert', 0.05);
  record('none', 0.1);
  await session.flush();
  assert.deepEqual(writes[0].pets[0].journal, {
    pats: 5,
    scenes: { desert: 110, 'sakura-forest': 100 }
  });
  assert.equal(writes[0].pets[0].sleepMs, 750);
  session.update(roster, { ...doc, values: writes[0] });
  assert.deepEqual(session.statistics().life.a, { pats: 5, favoriteScene: 'Desert' });
  assert.deepEqual(savedStatistics(roster, writes[0]), session.statistics());
  await session.flush();
  assert.equal(writes.length, 1, 'a read or replay must not write back');
});

test('Paseo keeps shared totals across removal, stale rosters and a host restart', async () => {
  const { ProgressSession, savedStatistics } = load('src/client/progress-session.ts');
  const { schema } = load('src/shared/pet-progress.ts').petProgressSettings;
  const session = new ProgressSession();
  const a = { id: 'a', species: 'dog' };
  const b = { id: 'b', species: 'dog' };
  const counts = { activeMs: 10, sleepMs: 0, balls: 1, steps: 500.9 };
  const original = schema.parse({
    pets: [
      { ...a, ...counts, joinedAt: 1 },
      { ...b, ...counts, joinedAt: 2 }
    ]
  });
  const writes = [];
  const doc = {
    status: 'ready',
    values: original,
    save: async (value) => {
      writes.push(schema.parse(value));
      return true;
    }
  };
  const total = { steps: 1000, balls: 2, joinedAt: 1 };
  session.update([a], { ...doc, values: { pets: [original.pets[0]] } });
  session.update([a], doc);
  session.update([a, b], doc);
  assert.deepEqual(session.statistics().totals, total, 'a new pet is never counted as removed');
  assert.equal(writes.length, 0);
  session.pat(a.id);
  session.update([b], doc);
  await Promise.resolve();
  const first = {
    walk: 500,
    catches: 1,
    catchers: 1,
    friends: 1,
    pats: 1,
    allRounder: 0,
    activeMs: 10,
    sleepMs: 0,
    explorer: 0,
    homeMs: 0,
    places: []
  };
  assert.deepEqual(writes[0], {
    pets: [original.pets[1]],
    archived: { steps: 500, balls: 1, joinedAt: 1 },
    records: first
  });
  assert.deepEqual(session.statistics().totals, total);
  assert.deepEqual(savedStatistics([b], original).totals, total);
  assert.deepEqual(savedStatistics([b], writes[0]), session.statistics());
  const remote = new ProgressSession();
  remote.update([a, b], doc);
  const newer = { ...doc, values: writes[0] };
  remote.update([a, b], newer);
  assert.deepEqual(remote.statistics().totals, total);
  remote.update([b], newer);
  assert.deepEqual(remote.statistics(), session.statistics());
  session.update([], newer);
  const records = { ...first, catchers: 2 };
  assert.deepEqual(writes.at(-1), { pets: [], archived: total, records });
  assert.deepEqual(savedStatistics([], writes.at(-1)), {
    stats: [],
    totals: total,
    life: {},
    records
  });
});

test('Paseo personal records never combine goals from different pets', () => {
  const { ProgressSession, savedStatistics } = load('src/client/progress-session.ts');
  const { schema } = load('src/shared/pet-progress.ts').petProgressSettings;
  const a = { id: 'walk-id', species: 'dog' };
  const b = { id: 'catch-id', species: 'dog' };
  const values = schema.parse({
    pets: [
      {
        ...a,
        joinedAt: 1,
        steps: 5000.9,
        balls: 0,
        activeMs: 100,
        sleepMs: 50,
        journal: { pats: 1, scenes: { desert: 60_000, 'crystal-cave': 31_000, none: 800_000 } }
      },
      {
        ...b,
        joinedAt: 2,
        steps: 4999.9,
        balls: 20,
        activeMs: 50,
        sleepMs: 90,
        journal: {
          pats: 20,
          scenes: { 'winter-forest': 70_000, 'crystal-cave': 31_000, unknown: 900_000 }
        }
      }
    ]
  });
  const session = new ProgressSession();
  session.sync([a, b], values);
  const expected = {
    walk: 5000,
    catches: 20,
    catchers: 1,
    friends: 2,
    pats: 20,
    allRounder: 2,
    activeMs: 100,
    sleepMs: 90,
    explorer: 1,
    homeMs: 70_000,
    places: ['desert', 'winter-forest']
  };
  assert.deepEqual(session.statistics().records, expected);
  assert.deepEqual(savedStatistics([], values).records, expected);
  session.sync([], values);
  const saved = schema.parse(session.snapshot());
  assert.doesNotMatch(JSON.stringify(saved), /walk-id|catch-id|dog/);
  assert.deepEqual(savedStatistics([], saved).records, expected);
  session.sync([], saved);
  assert.deepEqual(session.statistics().records, expected);
  const complete = structuredClone(values);
  complete.pets[1].steps = 5000;
  assert.equal(savedStatistics([], complete).records.allRounder, 3);

  const delayed = new ProgressSession();
  delayed.sync([a, b]);
  delayed.pat(b.id);
  delayed.sync([]);
  delayed.sync([], values);
  assert.deepEqual(delayed.statistics().records, expected);
});
