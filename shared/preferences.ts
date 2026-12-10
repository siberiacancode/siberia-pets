import { defineSettings } from '@getpaseo/plugin';
import { z } from 'zod';

export const spawnPacks = ['animals', 'pokemon', 'anime'] as const;

const randomSpawnPool = z.preprocess(
  (value) => (value === 'all' ? [...spawnPacks] : typeof value === 'string' ? [value] : value),
  z.array(z.enum(spawnPacks)).default([...spawnPacks])
);

export const schema = z.object({
  placement: z.enum(['header', 'footer']).default('header'),
  showToolbar: z.boolean().default(true),
  scene: z.string().default('sakura-forest'),
  sceneTheme: z.enum(['auto', 'light', 'dark']).default('auto'),
  sceneHeight: z.enum(['compact', 'normal', 'tall']).default('normal'),
  petSize: z.enum(['nano', 'small', 'medium', 'large']).default('medium'),
  movementSpeed: z.enum(['slow', 'normal', 'fast']).default('normal'),
  randomSpawnPool,
  maxPets: z.number().int().min(1).max(50).default(20),
  shinyProbability: z
    .number()
    .min(0)
    .max(1)
    .default(1 / 8192),
  throwBall: z.boolean().default(true),
  throwPets: z.boolean().default(true),
  petOnClick: z.boolean().default(true),
  reactToAgentActivity: z.boolean().default(false),
  pets: z.array(z.object({ id: z.string(), species: z.string() })).default([])
});
export type Settings = z.output<typeof schema>;
export const defaults = schema.parse({});
export const preferences = defineSettings({ id: 'preferences', scope: 'host', version: 1, schema });
