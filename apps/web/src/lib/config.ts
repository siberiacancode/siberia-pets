import LZString from 'lz-string';
import { z } from 'zod';

import { byId, scenes } from './assets';

const removedPetSchema = z.object({
  species: z.enum([
    'animals:clippy:black',
    'animals:clippy:brown',
    'animals:clippy:green',
    'animals:clippy:yellow',
    'animals:finley:blue',
    'animals:mod:purple',
    'animals:morph:purple',
    'animals:panda:brown',
    'animals:rocky:gray',
    'animals:rubber-duck:yellow',
    'animals:skeleton:blue',
    'animals:skeleton:brown',
    'animals:skeleton:green',
    'animals:skeleton:orange',
    'animals:skeleton:pink',
    'animals:skeleton:purple',
    'animals:skeleton:red',
    'animals:skeleton:warrior',
    'animals:skeleton:white',
    'animals:skeleton:yellow',
    'animals:zappy:yellow'
  ])
});

export const MAX_PETS = 20;
export const MAX_HASH = 4096;
export const configSchema = z.object({
  version: z.literal(1),
  pets: z
    .array(
      z.object({
        id: z
          .string()
          .min(1)
          .max(64)
          .regex(/^[\w-]+$/),
        species: z.string().refine((id) => byId.has(id), 'Неизвестный питомец')
      })
    )
    .max(MAX_PETS)
    .refine((pets) => new Set(pets.map((pet) => pet.id)).size === pets.length, 'Повторяющиеся ID'),
  scene: z.string().refine((id) => scenes.some((scene) => scene.id === id), 'Неизвестная сцена'),
  theme: z.enum(['light', 'dark']),
  speed: z.enum(['slow', 'normal', 'fast']),
  size: z.enum(['nano', 'small', 'medium', 'large']).default('large'),
  throwBall: z.boolean().default(true),
  throwPets: z.boolean().default(true),
  petOnClick: z.boolean().default(true)
});
export type WidgetConfig = z.infer<typeof configSchema>;
export const defaultConfig: WidgetConfig = {
  version: 1,
  pets: [
    { id: 'charizard', species: 'pokemon:charizard:default' },
    { id: 'makima', species: 'anime:makima:default' }
  ],
  scene: 'ancient-ruins',
  theme: 'dark',
  speed: 'normal',
  size: 'large',
  throwBall: true,
  throwPets: true,
  petOnClick: true
};
export function encodeConfig(config: WidgetConfig) {
  const hash = LZString.compressToEncodedURIComponent(JSON.stringify(configSchema.parse(config)));
  if (hash.length > MAX_HASH) throw new Error('Ссылка слишком длинная');
  return hash;
}
export function decodeConfig(hash: string): WidgetConfig {
  const value = hash.replace(/^#/, '');
  if (!value || value.length > MAX_HASH || !/^[\w+$-]+$/.test(value))
    throw new Error('Некорректная ссылка');
  const json = LZString.decompressFromEncodedURIComponent(value);
  if (!json || json.length > 20000) throw new Error('Некорректная конфигурация');
  const parsed: unknown = JSON.parse(json);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const config = parsed as Record<string, unknown>;
    if (Array.isArray(config.pets) && config.pets.length <= MAX_PETS) {
      // Old links stored size per pet. Read it before dropping retired pets.
      const first: unknown = config.pets[0];
      if (config.size == null && first && typeof first === 'object' && 'size' in first) {
        config.size = first.size;
      }
      config.pets = config.pets.filter((pet) => !removedPetSchema.safeParse(pet).success);
    }
  }
  return configSchema.parse(parsed);
}
