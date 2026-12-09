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

export type ToView =
  | { type: 'resume' }
  | { type: 'state'; settings: Settings; pets: Pet[]; assets: string }
  | { type: 'throwBall' };

export interface FromView {
  type: 'ready';
}
