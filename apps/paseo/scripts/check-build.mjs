import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const bundle = await readFile('dist/client/bundle.js', 'utf8');
const entry = await readFile('dist/index.client.tsx', 'utf8');
await readFile('dist/server/ai-stats.ts', 'utf8');
await readFile('dist/shared/pet-progress.ts', 'utf8');
await readFile('dist/shared/ai-stats.ts', 'utf8');
assert(bundle.includes('pets.work'), 'Pet work subscription missing from client');
assert(bundle.includes('Working together'), 'Work history missing from pet profile');
assert(!bundle.includes('AI activity'), 'Legacy host activity panel in bundle');
assert(!bundle.includes('pet-work.json'), 'Server-only activity storage leaked into client');
assert(entry.includes('./client/bundle.js'), 'Wrong Paseo client entry');
assert(bundle.includes(pkg.version), 'Wrong bundle version');
assert(bundle.includes('openPopover'), 'Popover missing from bundle');
assert(bundle.includes('National Pokédex'), 'Pokédex picker missing from bundle');
assert(!bundle.includes('Add creature'), 'Legacy full-screen catalog in bundle');
assert.equal(bundle.match(/\.addScreen\(/g)?.length, 1, 'Expected one statistics screen');
assert(bundle.includes('Pet leaderboard'), 'Pet leaderboard missing from client');
await writeFile(
  'dist/BUILD-INFO.json',
  `${JSON.stringify(
    { version: pkg.version, sha256: createHash('sha256').update(bundle).digest('hex') },
    null,
    2
  )}\n`
);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  `Verified Paseo Pets ${pkg.version}: statistics screen, catalog popover, correct client entry.`
);
