// Paseo-specific checks; the engine, scenes and catalog are tested in packages/core.
const assert = require('node:assert/strict');
const fs = require('node:fs');

require('./test-progress.cjs');
require('./test-statistics.cjs');

assert(!fs.existsSync('src/screens/catalog.tsx'));
const sidebar = fs.readFileSync('src/client/pets.tsx', 'utf8');
assert(sidebar.includes('openPopover(CatalogPopover)'));
assert.match(sidebar, /openScreen\(\{ screenId: 'statistics' \}\)/);
const manifest = JSON.parse(fs.readFileSync('paseo-plugin.json', 'utf8'));
assert.equal(manifest.id, 'paseo-pets', 'The Paseo plugin id must stay paseo-pets');
for (const file of [manifest.icon, ...manifest.media])
  assert(fs.existsSync(file), `Missing ${file}`);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('Paseo app checks passed.');
