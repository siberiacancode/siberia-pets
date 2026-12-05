import { usePreferredReducedMotion } from '@siberiacancode/reactuse';

// The reactuse hook reads window.matchMedia, which only desktop and web hosts have.
// Picking the hook once per module keeps the call order the same on every render.
const supported = typeof window !== 'undefined' && typeof window.matchMedia === 'function';

const reducedMotionUnavailable = () => false;

/** True when the system asks for less motion. Hosts without matchMedia (mobile) report false. */
export const useReducedMotion: () => boolean = supported
  ? () => usePreferredReducedMotion() === 'reduce'
  : reducedMotionUnavailable;
