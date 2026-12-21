import { build } from 'esbuild';
// Builds dist/: the extension (Node), the Pets view (browser), its styles, and the sprites and scenes as files.
import { cp, mkdir, rm } from 'node:fs/promises';

const ASSETS = '../../packages/assets';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/extension.ts'],
  outfile: 'dist/extension.js',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  external: ['vscode'],
  minify: true,
  legalComments: 'none'
});
await build({
  entryPoints: {
    webview: 'src/webview/main.tsx',
    scenes: 'src/webview/scenes.tsx',
    statistics: 'src/webview/statistics.tsx'
  },
  outdir: 'dist',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'chrome120',
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' }
});
for (const dir of ['animals', 'pokemon', 'anime', 'scenes'])
  await cp(`${ASSETS}/${dir}`, `dist/assets/${dir}`, { recursive: true });
await rm('licenses', { recursive: true, force: true });
await cp(`${ASSETS}/licenses`, 'licenses', { recursive: true });
await cp('../../LICENSE', 'LICENSE');
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('Built dist/.');
