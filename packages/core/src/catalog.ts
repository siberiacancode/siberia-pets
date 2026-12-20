import type { Behavior } from './behavior';

import { animeCharacters } from './anime-data';
import { createAnimalBehavior, createWeightedBehavior } from './behavior-data';
import { speciesRows } from './species-data';

export const PACK_LABELS = { animals: 'Animals', pokemon: 'Pokémon', anime: 'Anime' } as const;

export interface Species {
  behavior: Behavior;
  dexId?: number;
  /** Sprite for each animation state, as a URL the host can show. */
  frames: Partial<Record<string, string>>;
  generation: number;
  /** Original canvas and foot position; absent for legacy GIF packs. */
  geometry?: { width: number; height: number; footY: number };
  id: string;
  idle: string;
  /** Ready-to-display name; interfaces must preserve its spelling and case. */
  name: string;
  pack: keyof typeof PACK_LABELS;
  /** Visual scale around the foot anchor, independent of movement speed. */
  renderScale?: number;
  variant: string;
  walk: string;
}

/** Path of a sprite inside packages/assets. */
export function spritePath(
  pack: Exclude<Species['pack'], 'anime'>,
  name: string,
  variant: string,
  generation: number,
  state: string
) {
  const folder = pack === 'animals' ? `animals/${name}` : `pokemon/gen${generation}/${name}`;
  return `${folder}/${variant}_${state}_8fps.gif`;
}

/** Every sprite path the catalog uses. */
export const spritePaths: readonly string[] = [
  ...speciesRows.flatMap(([pack, name, variant, generation, , states]) =>
    states.split(' ').map((state) => spritePath(pack, name, variant, generation, state))
  ),
  ...animeCharacters.flatMap((character) => Object.values(character.frames))
];

/**
 * Builds the catalog with sprite URLs from `resolve`, which turns a path inside packages/assets
 * into something the host can show: a data URI in Paseo, a file URL in Orca.
 */
export function createCatalog(resolve: (path: string) => string) {
  const catalog: Species[] = speciesRows.map(([pack, name, variant, generation, dexId, states]) => {
    // Keep the legacy ID and sprite paths so saved dogs still resolve.
    const isLabrador = pack === 'animals' && name === 'dog' && variant === 'akita';
    const frames: Record<string, string> = {};
    for (const state of states.split(' '))
      frames[state] = resolve(spritePath(pack, name, variant, generation, state));
    const hasAnimalSheet = pack === 'animals' && Boolean(frames.sleep);
    return {
      id: `${pack}:${name}:${variant}`,
      name: isLabrador
        ? 'Labrador'
        : name.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      pack,
      renderScale: pack === 'pokemon' ? 0.9 : hasAnimalSheet || isLabrador ? 0.84 : 1,
      ...(hasAnimalSheet ? { geometry: { width: 64, height: 64, footY: 60 } } : {}),
      variant: isLabrador ? 'default' : variant,
      generation,
      ...(dexId == null ? {} : { dexId }),
      frames,
      behavior: createAnimalBehavior(name, frames, pack === 'pokemon'),
      idle: frames.idle,
      walk: frames.walk
    };
  });
  for (const character of animeCharacters) {
    const frames = Object.fromEntries(
      Object.entries(character.frames).map(([state, path]) => [state, resolve(path)])
    );
    catalog.push({
      id: `anime:${character.id}:default`,
      name: character.name,
      pack: 'pack' in character ? character.pack : 'anime',
      renderScale: 'renderScale' in character ? character.renderScale : 1.25,
      variant: 'default',
      generation: 0,
      frames,
      idle: frames.idle,
      walk: frames.walk,
      geometry: {
        width: character.frameWidth,
        height: character.frameHeight,
        footY: character.footY
      },
      behavior: createWeightedBehavior(character.behavior, frames)
    });
  }
  return { catalog, byId: new Map(catalog.map((species) => [species.id, species])) };
}

/** Empty canvas below the feet, scaled to the displayed GIF height. */
export function footOffset(species: Species, size: number): number {
  if (species.geometry)
    return (size * (species.geometry.height - species.geometry.footY)) / species.geometry.height;
  // Pokémon GIFs leave a small transparent margin below the feet.
  return species.pack === 'pokemon' ? (size * (species.renderScale ?? 1) * 2) / 32 : 0;
}
