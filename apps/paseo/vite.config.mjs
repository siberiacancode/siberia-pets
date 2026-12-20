import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Run from apps/paseo (pnpm --filter paseo-pets build). Sprites and scenes come from packages/assets.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  // The version shown in settings comes from package.json, so a release only bumps it there.
  define: { __PASEO_PETS_VERSION__: JSON.stringify(version) },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    lib: {
      entry: resolve('src/index.client.tsx'),
      formats: ['es'],
      fileName: () => 'index.client.js'
    },
    rollupOptions: {
      external: (id) =>
        /^(?:react|react-native|@getpaseo\/plugin|@tanstack\/react-query|zod)(?:\/|$)/.test(id),
      output: { inlineDynamicImports: true }
    }
  },
  plugins: [
    {
      name: 'paseo-distribution',
      async closeBundle() {
        const { mkdir, copyFile, writeFile, cp } = await import('node:fs/promises');
        await mkdir('dist/client', { recursive: true });
        await copyFile('dist/index.client.js', 'dist/client/bundle.js');
        await cp('src/shared', 'dist/shared', { recursive: true });
        await cp('src/server', 'dist/server', { recursive: true });
        await writeFile(
          'dist/index.server.ts',
          await (await import('node:fs/promises')).readFile('src/index.server.ts', 'utf8')
        );
        await copyFile('paseo-plugin.json', 'dist/paseo-plugin.json');
        await mkdir('dist/images', { recursive: true });
        await copyFile('images/icon.png', 'dist/images/icon.png');
        for (const file of ['OVERVIEW.md']) await copyFile(file, `dist/${file}`);
        await cp('../../packages/assets/licenses', 'dist/licenses', { recursive: true });
        const manifest = JSON.parse(
          await (await import('node:fs/promises')).readFile('paseo-plugin.json', 'utf8')
        );
        for (const media of manifest.media ?? []) {
          if (media.startsWith('https://')) continue;
          await mkdir((await import('node:path')).dirname(`dist/${media}`), { recursive: true });
          await copyFile(media, `dist/${media}`);
        }
        await writeFile('dist/index.client.tsx', "export { default } from './client/bundle.js';\n");
        await (await import('node:fs/promises')).unlink('dist/index.client.js');
      }
    }
  ]
});
