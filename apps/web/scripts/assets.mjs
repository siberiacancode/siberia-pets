import { cp, mkdir, rm } from 'node:fs/promises';

const destination = new URL('../public/assets/', import.meta.url);
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await cp(new URL('../../../packages/assets/', import.meta.url), destination, {
  recursive: true,
  filter: (source) => !source.endsWith('package.json')
});
