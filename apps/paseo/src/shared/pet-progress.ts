import { defineSettings } from '@getpaseo/plugin';
import { z } from 'zod';

const count = z.number().int().nonnegative();
const duration = z.number().nonnegative();
const records = z.object({
  walk: count,
  catches: count,
  catchers: count,
  friends: count,
  pats: count,
  allRounder: count.max(3),
  activeMs: duration,
  sleepMs: duration,
  explorer: count,
  homeMs: duration,
  places: z.array(z.string())
});

export const petProgressSettings = defineSettings({
  id: 'pet-progress',
  scope: 'host',
  version: 1,
  schema: z.object({
    pets: z
      .array(
        z.object({
          id: z.string(),
          species: z.string(),
          joinedAt: z.number().nonnegative(),
          steps: z.number().nonnegative(),
          activeMs: duration,
          sleepMs: duration,
          balls: count,
          journal: z
            .object({
              pats: count,
              scenes: z.record(z.string(), duration)
            })
            .optional()
        })
      )
      .default([]),
    archived: z
      .object({
        joinedAt: z.number().nonnegative(),
        steps: count,
        balls: count
      })
      .optional(),
    records: records.optional()
  })
});

export type SavedProgress = z.output<typeof petProgressSettings.schema>;
