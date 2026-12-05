import { Buffer } from 'node:buffer';
// Orca installs at most 2000 files per plugin, so the build packs the 2790 sprite GIFs into one file
// per group (animals, and Pokémon by generation) with an index of where each sprite sits.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function writeSpritePacks(assetsDir, outDir) {
  const groups = [
    ['animals', 'animals'],
    ['anime', 'anime']
  ];
  for (const gen of (await readdir(join(assetsDir, 'pokemon'))).sort())
    groups.push([`pokemon-${gen}`, `pokemon/${gen}`]);
  const index = { packs: [], files: {} };
  for (const [name, dir] of groups) {
    const files = (await readdir(join(assetsDir, dir), { recursive: true }))
      .filter((f) => f.endsWith('.gif'))
      .map((f) => f.split('\\').join('/'))
      .sort();
    const parts = [];
    let offset = 0;
    for (const file of files) {
      const bytes = await readFile(join(assetsDir, dir, file));
      index.files[`${dir}/${file}`] = [index.packs.length, offset, bytes.length];
      parts.push(bytes);
      offset += bytes.length;
    }
    index.packs.push(`sprites/${name}.bin`);
    await writeFile(join(outDir, 'sprites', `${name}.bin`), Buffer.concat(parts));
  }
  await writeFile(join(outDir, 'sprites', 'index.json'), JSON.stringify(index));
  return index;
}
