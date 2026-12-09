export const spawnPacks = ['animals', 'pokemon', 'anime'] as const;
export type SpawnPack = (typeof spawnPacks)[number];

/** Accept settings saved before the pool became a multiple selection. */
export function normalizeSpawnPool(value: unknown): SpawnPack[] {
  if (value === undefined || value === 'all') return [...spawnPacks];
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const labels = { animals: 'Animals', pokemon: 'Pokémon', anime: 'Anime' };
    return spawnPacks.filter(
      (pack) => (Reflect.get(value, pack) ?? Reflect.get(value, labels[pack])) !== false
    );
  }
  const values = Array.isArray(value) ? value : [value];
  return spawnPacks.filter((pack) => values.includes(pack));
}
