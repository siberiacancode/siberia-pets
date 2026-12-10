import LZString from 'lz-string';
import { z } from 'zod';

import { byId, scenes } from './assets';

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
  // Old links stored size per pet. Use the first pet's size as the shared setting.
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const config = parsed as Record<string, unknown>;
    const first = Array.isArray(config.pets) ? (config.pets[0] as unknown) : undefined;
    if (config.size == null && first && typeof first === 'object' && 'size' in first) {
      return configSchema.parse({ ...config, size: first.size });
    }
  }
  return configSchema.parse(parsed);
}
