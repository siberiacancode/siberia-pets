import { useSubscription } from '@getpaseo/plugin/client';
import { useState } from 'react';

import type { PetWork, WorkRecords } from '../shared/ai-stats';

import { aiStats, workRecords } from '../shared/ai-stats';

export function usePetWork(petId: string) {
  const [work, setWork] = useState<PetWork>();
  const { status } = useSubscription(aiStats, { petId }, setWork);
  return { status, work: status === 'live' ? work : undefined };
}

export function useWorkRecords() {
  const [records, setRecords] = useState<WorkRecords>();
  const { status } = useSubscription(workRecords, {}, setRecords);
  return status === 'live' ? records : undefined;
}
