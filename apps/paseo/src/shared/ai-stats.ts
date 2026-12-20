import { defineSubscription } from '@getpaseo/plugin';
import { z } from 'zod';

const count = z.number().int().nonnegative();

export const aiStats = defineSubscription({
  name: 'pets.work',
  input: z.object({ petId: z.string() }),
  event: z.object({
    projects: count,
    sessions: count,
    completed: count,
    favoriteModel: z.string().optional()
  })
});

export type PetWork = z.output<typeof aiStats.event>;

export const workRecords = defineSubscription({
  name: 'pets.work-records',
  input: z.object({}),
  event: z.object({
    projects: count,
    sessions: count,
    actions: count
  })
});

export type WorkRecords = z.output<typeof workRecords.event>;
