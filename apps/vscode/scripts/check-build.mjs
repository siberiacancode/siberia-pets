import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const ext = await readFile('dist/extension.js', 'utf8');
assert(ext.includes('registerWebviewViewProvider'), 'Extension entry is missing the Pets view');
assert(!/require\("@siberia-pets/.test(ext), 'The shared core must be bundled into the extension');
const view = await readFile('dist/webview.js', 'utf8');
assert(view.includes('acquireVsCodeApi'), 'Webview script is incomplete');
const styles = await readFile('dist/webview.css', 'utf8');
assert(styles.includes('.scene'), 'Missing sidebar styles');
assert(ext.includes('createWebviewPanel'), 'Missing editor panels');
const scenes = await readFile('dist/scenes.js', 'utf8');
assert(scenes.includes('acquireVsCodeApi'), 'Missing scene picker script');
const sceneStyles = await readFile('dist/scenes.css', 'utf8');
assert(sceneStyles.includes('.scene-grid'), 'Missing scene gallery styles');
const statistics = await readFile('dist/statistics.js', 'utf8');
assert(statistics.includes('acquireVsCodeApi'), 'Missing statistics script');
const pageStyles = await readFile('dist/statistics.css', 'utf8');
assert(pageStyles.includes('.statistics-page'), 'Missing statistics page styles');
const files = (dir) =>
  readdir(dir, { recursive: true }).then((l) => l.filter((f) => /\.(?:gif|webp)$/.test(f)));
for (const dir of ['animals', 'pokemon', 'anime', 'scenes']) {
  assert.equal(
    (await files(`dist/assets/${dir}`)).length,
    (await files(`../../packages/assets/${dir}`)).length,
    `dist/assets/${dir} is incomplete`
  );
}
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  `Verified Pixel Pets ${pkg.version}: extension, view and ${(await files('dist/assets')).length} images.`
);
