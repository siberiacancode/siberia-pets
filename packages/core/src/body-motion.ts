import type { Species } from './catalog';
import type { Frame } from './engine/step';

import { snapPixel } from './scene-size';

export type BodyMotion = 'breathe' | 'none' | 'run' | 'sleep' | 'walk';

// Leave breathing and squash to the GIF. Retain the four-step lift on each stride.
export function bodyLift(kind: BodyMotion, seconds: number, size: number, reduced = false) {
  if (reduced || (kind !== 'walk' && kind !== 'run')) return 0;
  const stride = kind === 'run' ? 0.2 : 0.25;
  const height = size * (kind === 'run' ? 0.03 : 0.015);
  const phase = (Math.max(0, seconds) % stride) / stride;
  const step = Math.floor(phase * 8);
  return (height * Math.min(step, 8 - step)) / 4;
}

export function spritePosition(
  frame: Frame,
  species: Species,
  size: number,
  ratio: number,
  seconds: number,
  reduced = false
) {
  const motion = species.behavior.states[frame.state]?.bodyMotion ?? 'none';
  const lift = bodyLift(motion, seconds, size * (species.renderScale ?? 1), reduced);
  return {
    x: snapPixel(frame.x, ratio),
    y: snapPixel(-frame.y - lift, ratio)
  };
}
