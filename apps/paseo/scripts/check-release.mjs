import { access, readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import process from 'node:process';

const root = resolve('dist');
const manifest = JSON.parse(await readFile(resolve(root, 'paseo-plugin.json'), 'utf8'));
if (process.env.ASSET_RIGHTS_CONFIRMED !== 'true')
  throw new Error('Public redistribution rights must be confirmed by the project owner.');
if (process.env.RUNTIME_VERIFIED !== 'true')
  throw new Error('Verify the plugin inside Paseo before release.');
if (!manifest.media?.some((path) => /\.(?:png|jpe?g|webp|gif)$/i.test(path)))
  throw new Error('Add real UI screenshots to manifest.media before release.');
for (const path of [
  'OVERVIEW.md',
  'index.client.tsx',
  'index.server.ts',
  manifest.icon,
  ...manifest.media
]) {
  if (!path) throw new Error('Missing required release path');
  if (path.startsWith('https://')) continue;
  const target = resolve(root, path);
  const rel = relative(root, target);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`Invalid path: ${path}`);
  await access(target);
}
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('Release metadata checks passed.');
