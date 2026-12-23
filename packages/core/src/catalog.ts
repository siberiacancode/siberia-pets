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
  /** Former labels and alternate names that still work in search. */
  searchAliases?: readonly string[];
  variant: string;
  walk: string;
}

// Labels can change independently of the saved IDs, sprite folders and behavior keys.
const ANIMAL_LABELS: Partial<Record<string, Pick<Species, 'name' | 'searchAliases' | 'variant'>>> =
  {
    'animals:cockatiel:brown': {
      name: 'Parrot',
      variant: 'Brown',
      searchAliases: ['cockatiel brown']
    },
    'animals:cockatiel:gray': {
      name: 'Parrot',
      variant: 'Gray',
      searchAliases: ['cockatiel gray']
    },
    'animals:cockatiel:piedpearl': {
      name: 'Parrot',
      variant: 'Pied Pearl',
      searchAliases: ['cockatiel pied pearl', 'cockatiel piedpearl']
    },
    'animals:cockatiel:whiteface': {
      name: 'Parrot',
      variant: 'Whiteface',
      searchAliases: ['cockatiel whiteface']
    },
    'animals:deno:green': {
      name: 'Dinosaur',
      variant: 'Brachiosaurus',
      searchAliases: ['deno green', 'dinosaur green']
    },
    'animals:dinosaur:t-rex': {
      name: 'Dinosaur',
      variant: 'T-Rex',
      searchAliases: ['dinosaur t rex', 'tyrannosaurus rex']
    },
    'anime:akita-inu:default': { name: 'Dog', variant: 'Akita Inu' },
    'animals:corgi:default': { name: 'Dog', variant: 'Corgi' },
    'animals:dog:akita': { name: 'Dog', variant: 'Labrador' },
    'animals:dog:black': { name: 'Dog', variant: 'Border Collie', searchAliases: ['dog black'] },
    'animals:dog:brown': { name: 'Dog', variant: 'Beagle', searchAliases: ['dog brown'] },
    'animals:dog:red': { name: 'Dog', variant: 'Cocker Spaniel', searchAliases: ['dog red'] },
    'animals:dog:white': { name: 'Dog', variant: 'Samoyed', searchAliases: ['dog white'] },
    'animals:horse:magical': {
      name: 'Horse',
      variant: 'Unicorn',
      searchAliases: ['horse magical']
    },
    'animals:horse:warrior': { name: 'Horse', variant: 'Flame', searchAliases: ['horse warrior'] },
    'animals:panda:black': {
      name: 'Panda',
      variant: 'Giant',
      searchAliases: ['giant panda', 'panda black']
    },
    'animals:red-panda:default': { name: 'Panda', variant: 'Red', searchAliases: ['red panda'] }
  };

function displayName(value: string) {
  return value.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// Saved IDs also drive behavior and shared links. Only the on-disk folders change.
const ANIMAL_FOLDERS: Record<string, string> = {
  'deno/green': 'dinosaur/brachiosaurus',
  'corgi/default': 'dog/corgi',
  'dog/akita': 'dog/labrador',
  'dog/red': 'dog/cocker-spaniel',
  'dog/black': 'dog/border-collie',
  'dog/brown': 'dog/beagle',
  'dog/white': 'dog/samoyed',
  'red-panda/default': 'panda/red',
  'panda/black': 'panda/giant',
  'horse/magical': 'horse/unicorn',
  'horse/warrior': 'horse/flame'
};

/** Path of a sprite inside packages/assets. */
export function spritePath(
  pack: Exclude<Species['pack'], 'anime'>,
  name: string,
  variant: string,
  generation: number,
  state: string
) {
  const key = `${name}/${variant}`;
  if (pack === 'pokemon') return `pokemon/gen${generation}/${key}/${state}.gif`;
  if (name === 'totoro') return `anime/totoro/default/${state}.gif`;
  return `animals/${ANIMAL_FOLDERS[key] ?? key}/${state}.gif`;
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
    // Display names and categories can change without breaking saved IDs or sprite paths.
    const id = `${pack}:${name}:${variant}`;
    const isTotoro = pack === 'animals' && name === 'totoro';
    const frames: Record<string, string> = {};
    for (const state of states.split(' '))
      frames[state] = resolve(spritePath(pack, name, variant, generation, state));
    const largeSheet =
      pack === 'animals' &&
      (['chicken', 'corgi', 'deno', 'dinosaur'].includes(name) ||
        (name === 'dog' && variant === 'red'));
    const geometry = largeSheet
      ? { width: 100, height: 100, footY: 94 }
      : pack === 'animals' && frames.sleep
        ? { width: 64, height: 64, footY: 60 }
        : undefined;
    return {
      id,
      ...(ANIMAL_LABELS[id] ?? {
        name: displayName(name),
        variant: isTotoro ? 'default' : pack === 'animals' ? displayName(variant) : variant
      }),
      pack: isTotoro ? 'anime' : pack,
      renderScale: pack === 'pokemon' ? 0.9 : isTotoro ? 1.8 : 0.84,
      ...(geometry ? { geometry } : {}),
      generation,
      ...(dexId == null ? {} : { dexId }),
      frames,
      behavior: createAnimalBehavior(
        name,
        frames,
        pack === 'pokemon',
        largeSheet ? 1.01 : undefined
      ),
      idle: frames.idle,
      walk: frames.walk
    };
  });
  for (const character of animeCharacters) {
    const id = `anime:${character.id}:default`;
    const frames = Object.fromEntries(
      Object.entries(character.frames).map(([state, path]) => [state, resolve(path)])
    );
    catalog.push({
      id,
      ...(ANIMAL_LABELS[id] ?? { name: character.name, variant: 'default' }),
      pack: 'pack' in character ? character.pack : 'anime',
      renderScale: 'renderScale' in character ? character.renderScale : 1.25,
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
