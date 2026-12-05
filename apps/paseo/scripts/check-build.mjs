import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const bundle = await readFile('dist/client/bundle.js', 'utf8');
const entry = await readFile('dist/index.client.tsx', 'utf8');
assert(entry.includes('./client/bundle.js'), 'Wrong Paseo client entry');
assert(bundle.includes(pkg.version), 'Wrong bundle version');
assert(bundle.includes('openPopover'), 'Popover missing from bundle');
assert(bundle.includes('National Pokédex'), 'Pokédex picker missing from bundle');
assert(!bundle.includes('Add creature'), 'Legacy full-screen catalog in bundle');
assert(!bundle.includes('addScreen('), 'Unexpected legacy screen registration');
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
  `Verified Paseo Pets ${pkg.version}: popover, no legacy catalog, correct client entry.`
);
