const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { setImmediate } = require('node:timers/promises');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  });
  const result = {};
  compileFunction(outputText, ['require', 'exports'])((id) => {
    if (id === '@siberia-pets/core')
      return {
        ...load('../../packages/core/src/achievement-records.ts'),
        ...load('../../packages/core/src/progress.ts'),
        ...load('../../packages/core/src/pet-history.ts')
      };
    return load(path.resolve(path.dirname(file), `${id}.ts`));
  }, result);
  return result;
}

const { Progress } = load('src/progress.ts');
const cat = { id: 'one', species: 'animals:cat:ginger' };
const legacy = [{ ...cat, joinedAt: 123, balls: 3, steps: 999.5, activeMs: 2000, sleepMs: 0 }];

test('Orca merges legacy progress with early activity and keeps shared totals after removal', async () => {
  const writes = [];
  const progress = new Progress(async (key, value) => writes.push({ key, value }));
  progress.open([cat]);
  progress.pat(cat.id);
  progress.record(
    { ...cat, state: 'walk', x: 0, y: 0 },
    { frame: { x: 10 }, caught: true },
    { behavior: { states: { walk: { motion: 'walk' } } } },
    20,
    2,
    'desert'
  );
  await progress.flush();
  assert.equal(writes.length, 0);
  progress.restore(legacy);
  progress.restore(legacy);
  await progress.flush();
  const totals = { steps: 1000, balls: 4, joinedAt: 123 };
  const records = {
    walk: 1000,
    catches: 4,
    catchers: 1,
    friends: 1,
    pats: 1,
    allRounder: 0,
    activeMs: 2100,
    sleepMs: 0,
    explorer: 0,
    homeMs: 100,
    places: []
  };
  assert.deepEqual(progress.statistics(), {
    stats: [{ ...legacy[0], steps: 1000.5, balls: 4, activeMs: 2100 }],
    totals,
    records,
    life: { one: { pats: 1, favoriteScene: 'Desert' } }
  });
  await progress.flush();
  assert.deepEqual(
    writes.map(({ key }) => key),
    ['petStats']
  );
  const reopened = new Progress(async (key, value) => writes.push({ key, value }));
  reopened.open([cat]);
  reopened.restore(writes[0].value);
  assert.deepEqual(reopened.statistics(), progress.statistics());
  reopened.change([]);
  await setImmediate();
  assert.deepEqual(writes.slice(1), [
    { key: 'pets', value: [] },
    { key: 'petStats', value: { pets: [], archived: totals, records } }
  ]);
  assert.deepEqual(reopened.statistics(), { stats: [], totals, records, life: {} });
  const empty = new Progress(async () => {});
  empty.open([]);
  empty.restore(writes.at(-1).value);
  assert.deepEqual(empty.statistics(), reopened.statistics());
});

test('Orca coalesces slow writes and retries a failed checkpoint', async () => {
  const writes = [];
  const gate = Promise.withResolvers();
  const progress = new Progress(async (key, value) => {
    writes.push({ key, value });
    if (writes.length === 1) await gate.promise;
    if (writes.length === 2) throw new Error('offline');
  });
  progress.open([cat]);
  progress.restore(legacy);
  progress.pat(cat.id);
  const saving = progress.flush();
  progress.pat(cat.id);
  void progress.flush();
  progress.pat(cat.id);
  void progress.flush();
  assert.equal(writes.length, 1);
  gate.resolve();
  await saving;
  await setImmediate();
  await progress.flush();
  assert.deepEqual(
    writes.map(({ value }) => value.pets[0].journal.pats),
    [1, 3, 3]
  );
});

test('Orca preserves unreadable history and never prunes after a failed roster write', async () => {
  const writes = [];
  const progress = new Progress(async (key) => {
    writes.push(key);
    if (key === 'pets') throw new Error('read-only');
  });
  progress.open([cat]);
  progress.restore({ pets: [{}] });
  progress.pat(cat.id);
  await progress.flush();
  assert.deepEqual(writes, []);
  progress.restore(legacy);
  await progress.flush();
  progress.change([]);
  await setImmediate();
  await progress.flush();
  assert.deepEqual(writes, ['petStats', 'pets']);
});
