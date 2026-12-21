import type { AchievementRecords, PetStats, PetTotals } from '@siberia-pets/core';

// Messages between the extension and the Pets view.
export interface Settings {
  maxPets: number;
  movementSpeed: 'fast' | 'normal' | 'slow';
  petOnClick: boolean;
  petSize: 'large' | 'medium' | 'nano' | 'small';
  randomSpawnPool: ('animals' | 'anime' | 'pokemon')[];
  scene: string;
  sceneTheme: 'auto' | 'dark' | 'light';
  shinyProbability: number;
  throwBall: boolean;
  throwPets: boolean;
}

export interface Pet {
  id: string;
  species: string;
}

export interface PetLife {
  favoriteLanguage?: string;
  favoriteScene?: string;
  lines: number;
  pats: number;
  projects: number;
  sessions: number;
}

export interface SceneReport {
  scene?: string;
  stats: PetStats[];
}

export type ToView =
  | { type: 'resume' }
  | { type: 'snapshotStats'; request: number }
  | { type: 'state'; settings: Settings; pets: Pet[]; stats: PetStats[]; assets: string }
  | { type: 'throwBall' }
  | { type: 'watchStats'; enabled: boolean };

export type FromView =
  | ({ type: 'liveStats' | 'saveStats' } & SceneReport)
  | ({ type: 'snapshotStats'; request: number } & SceneReport)
  | { type: 'pat'; id: string }
  | { type: 'ready' };

export type FromScenes =
  | { type: 'ready' }
  | { type: 'selectScene'; scene: string }
  | { type: 'selectTheme'; sceneTheme: Settings['sceneTheme'] };

export interface ToScenes extends Pick<Settings, 'scene' | 'sceneTheme'> {
  assets: string;
  type: 'scenes';
}

export interface FromStatistics {
  type: 'addPet' | 'ready';
}

export interface ToStatistics {
  assets: string;
  life?: Record<string, PetLife>;
  records: AchievementRecords;
  scene: string;
  sceneTheme: Settings['sceneTheme'];
  stats: PetStats[];
  totals: PetTotals;
  type: 'stats';
}
