import type { Species } from '@siberia-pets/core';

import { createCatalog, createScenes } from '@siberia-pets/core';

// Orca serves the plugin folder to its panel. Scene images are plain files next to panel.html;
// sprites come packed in a few files (see sprite-packs.mjs), because Orca installs at most 2000
// files per plugin. The panel reads the packs once and shows each sprite through a blob: URL.
const BASE = 'assets/';

export const scenes = createScenes((path) => BASE + path);
export const catalog: Species[] = [];
export const byId = new Map<string, Species>();

interface SpriteIndex {
  files: Record<string, [pack: number, offset: number, length: number] | undefined>;
  packs: string[];
}

export async function loadSprites(): Promise<void> {
  const index = (await (await fetch(`${BASE}sprites/index.json`)).json()) as SpriteIndex;
  const packs = await Promise.all(
    index.packs.map(async (pack) => (await fetch(BASE + pack)).arrayBuffer())
  );
  const urls = new Map<string, string>();
  const resolve = (path: string) => {
    let url = urls.get(path);
    if (!url) {
      const entry = index.files[path];
      if (!entry) throw new Error(`Missing sprite ${path}`);
      const [pack, offset, length] = entry;
      url = URL.createObjectURL(
        new Blob([new Uint8Array(packs[pack], offset, length)], { type: 'image/gif' })
      );
      urls.set(path, url);
    }
    return url;
  };
  const loaded = createCatalog(resolve);
  catalog.splice(0, catalog.length, ...loaded.catalog);
  byId.clear();
  for (const [id, species] of loaded.byId) byId.set(id, species);
}
