import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import process from 'node:process';
import { compileFunction } from 'node:vm';

const result = await build({
  entryPoints: ['src/progress-history.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['vscode'],
  write: false
});
const module = { exports: {} };
const require = createRequire(import.meta.url);
compileFunction(result.outputFiles[0].text, ['require', 'module', 'exports'])(
  (name) => (name === 'vscode' ? {} : require(name)),
  module,
  module.exports
);
const { ProgressHistory } = module.exports;
const pet = { id: 'a', species: 'animals:cat:ginger' };
const other = { ...pet, id: 'b' };
const initial = { ...pet, joinedAt: 1, activeMs: 20000, sleepMs: 3000, steps: 110.8, balls: 9 };
const history = new ProgressHistory([pet], [initial]);
const read = () => history.statistics().life.a;

// Only new time belongs to each scene. The same checkpoint may arrive more than once.
const report = (scene, elapsed) =>
  history.record({ scene, stats: [{ ...initial, activeMs: initial.activeMs + elapsed }] });
report('desert', 2000);
report('desert', 2000);
report('sakura-forest', 3500);
assert.equal(read().favoriteScene, 'Desert');
report('sakura-forest', 4500);
report('none', 9000);
report('invalid', 13500);
report(undefined, 18000);
report('desert', 18100);
assert.equal(read().favoriteScene, 'Sakura Forest');
history.pat(pet.id);

// Each pet starts with its own first edit, even in a session already in progress.
const now = new Date(2026, 2, 8, 23, 59, 57).getTime();
const edit = { language: 'python', project: '1'.repeat(64), lines: 6 };
history.edit(edit, now);
history.sync([pet, other], history.snapshot());
const first = now + 5000;
history.edit({ ...edit, language: 'go', lines: 2 }, first);
history.edit({ ...edit, language: 'go', lines: 5 }, first + 29 * 60_000);
assert.equal(read().sessions, 1);
history.edit({ ...edit, project: '2'.repeat(64), lines: 0 }, first + 59 * 60_000);
assert.equal(read().sessions, 2);
assert.equal(read().projects, 2);
assert.equal(read().lines, 13);
assert.equal(history.statistics().life.b.lines, 7);
assert.equal(history.statistics().life.b.favoriteLanguage, 'Go');
assert.equal(history.statistics().life.b.pats, 0);

// Old checkpoints keep the same favorites, work totals and session clock without restoring daily data.
const saved = structuredClone(history.snapshot());
const legacy = structuredClone(saved);
Object.assign(legacy.journal.a, {
  days: { '2026-03-08': { ms: 2700, steps: 4, balls: 1, lines: 6 } },
  bestDay: { date: '2026-03-08', lines: 6 },
  bestSteps: 4,
  bestBalls: 1,
  longestActiveMs: 1200
});
const restored = new ProgressHistory([pet, other], legacy);
assert.deepEqual(restored.snapshot(), saved);
assert.deepEqual(restored.statistics(), history.statistics());
restored.edit(edit, first + 60 * 60_000);
restored.sync([pet, other], legacy);
const latest = restored.statistics().life.a;
assert.equal(latest.sessions, 2);
assert.equal(latest.lines, 19);
assert.equal(latest.favoriteLanguage, 'Python');
assert.equal(latest.pats, 1);
process.stdout.write('Favorite scenes, journal migration and work sessions passed.\n');
