// Orca-specific checks; the engine, scenes and catalog are tested in packages/core.
const assert = require('node:assert/strict');
const fs = require('node:fs');

require('./test-progress.cjs');

const manifest = JSON.parse(fs.readFileSync('orca-plugin.json', 'utf8'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.equal(manifest.version, pkg.version, 'orca-plugin.json and package.json versions differ');
assert.equal(manifest.id, 'siberia-pets', 'The Orca plugin id must not change');
assert(!manifest.id.startsWith('orca'), 'Ids starting with orca are reserved');
assert.equal(manifest.execution, 'sandboxed-ui');

// The scene picker in Orca's Settings lists exactly the shared scenes.
const scenes = [
  ...fs
    .readFileSync('../../packages/core/src/scenes.ts', 'utf8')
    .matchAll(/\{\s*id:\s*'([\w-]+)',\s*name:\s*'([^']+)'/g)
];
const scene = manifest.contributes.settings.find((s) => s.key === 'scene');
assert.deepEqual(
  scene.enum,
  scenes.map((m) => m[1])
);
assert.deepEqual(
  scene.enumLabels,
  scenes.map((m) => m[2])
);

// Every declared setting is in the panel's Settings type, and the other way round.
const type = fs
  .readFileSync('src/settings.ts', 'utf8')
  .match(/export interface Settings \{([^}]*)\}/)[1];
const keys = [...type.matchAll(/^\s*(\w+):/gm)].map((m) => m[1]).sort();
assert.deepEqual(manifest.contributes.settings.map((s) => s.key).sort(), keys);
for (const s of manifest.contributes.settings) {
  if (s.enum) {
    assert(s.enum.includes(s.default), `${s.key}: default not in enum`);
    assert.equal(s.enumLabels.length, s.enum.length, `${s.key}: one label per value`);
  }
}

const kinds = manifest.capabilities.map((c) => c.kind).sort();
assert.deepEqual(kinds, ['settings:own', 'storage:own'], 'Pets for Orca does not read agents');
for (const file of [
  manifest.icon,
  manifest.cover?.path,
  ...(manifest.screenshots ?? []).map((s) => s.path)
].filter(Boolean))
  assert(fs.existsSync(file), `Missing ${file}`);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('Orca app checks passed.');
