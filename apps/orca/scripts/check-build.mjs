import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile('dist/orca-plugin.json', 'utf8'));
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
assert.equal(manifest.version, pkg.version, 'Wrong manifest version in dist');
const html = await readFile('dist/panel.html', 'utf8');
assert(html.includes('./app/panel.js'), 'Panel script missing from panel.html');
const js = await readFile('dist/app/panel.js', 'utf8');
assert(js.includes(pkg.version), 'Wrong bundle version');
assert(
  js.includes('Pet leaderboard') && js.includes('Shared achievements'),
  'Missing statistics page'
);
const css = await readFile('dist/app/panel.css', 'utf8');
assert(css.includes('.statistics-page'), 'Missing statistics styles');
assert(
  !/https?:\/\/(?!github\.com\/siberiacancode|react\.dev|reactjs\.org)[^\s"'`]+\.(?:js|css|png|gif|webp)(?![a-z])/.test(
    js
  ),
  'The panel must not load anything from the network'
);
const all = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((e) =>
  e.isFile()
);
const { stat } = await import('node:fs/promises');
let bytes = 0;
for (const e of all) bytes += (await stat(`${e.parentPath}/${e.name}`)).size;
// Orca refuses plugins with more than 2000 entries or 50 MiB (src/main/plugins/artifacts/plugin-content-hash.ts).
const entries = (await readdir('dist', { recursive: true })).length;
assert(entries < 1800, `Too many files for Orca: ${entries} entries`);
assert(bytes < 45 * 1024 * 1024, `Too big for Orca: ${(bytes / 1048576).toFixed(1)} MiB`);
const index = JSON.parse(await readFile('dist/assets/sprites/index.json', 'utf8'));
const gifs = (await readdir('../../packages/assets', { recursive: true }))
  .filter((f) => f.endsWith('.gif'))
  .map((f) => f.split('\\').join('/'));
assert.equal(Object.keys(index.files).length, gifs.length, 'Sprite packs are missing sprites');
for (const file of gifs) assert(index.files[file], `Not packed: ${file}`);
const scenes = (await readdir('../../packages/assets/scenes', { recursive: true })).filter((f) =>
  f.endsWith('.webp')
);
for (const file of scenes) await stat(`dist/assets/scenes/${file}`);
for (const file of [
  'README.md',
  'LICENSE',
  'licenses/animals.txt',
  'licenses/finley.txt',
  manifest.icon
])
  await readFile(`dist/${file}`);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  `Verified Pets for Orca ${pkg.version}: ${entries} entries, ${(bytes / 1048576).toFixed(1)} MiB, ${gifs.length} sprites in ${index.packs.length} packs, ${scenes.length} scene images.`
);
