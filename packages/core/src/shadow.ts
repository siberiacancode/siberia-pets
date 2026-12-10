import type { Species } from './catalog';

import { shadowBounds } from './shadow-bounds';

/** Three pixel rows, centered on the feet; stays on the ground during jumps. */
export function shadowGeometry(
  size: number,
  elevation = 0,
  visibleWidth = size * 0.5,
  nativeSize = 64
) {
  const pixel = Math.max(1, Math.round(size / nativeSize));
  const distance = Math.min(1, Math.max(0, elevation) / Math.max(1, size * 2));
  const halfWidth = Math.max(pixel * 3, Math.round(visibleWidth * 0.42 * (1 - distance * 0.4)));
  const width = halfWidth * 2;
  return {
    height: pixel * 3,
    inset: pixel * 2,
    left: Math.round((size - width) / 2),
    opacity: 1 - distance * 0.65,
    pixel,
    width
  };
}

/** Match the demo's silhouette-based width rather than the transparent GIF canvas. */
export function petShadowGeometry(species: Species, size: number, elevation = 0) {
  const [visible, canvas] = shadowBounds[species.id] ?? [32, 64];
  const visualSize = size * (species.renderScale ?? 1);
  const geometry = shadowGeometry(visualSize, elevation, (visualSize * visible) / canvas, canvas);
  return { ...geometry, left: Math.round((size - geometry.width) / 2) };
}

export const SHADOW_COLOR = 'rgba(20, 16, 32, 0.26)';

/** Supplied demo's day/night ground-shadow palette. */
const sceneShadowColors: Partial<Record<string, readonly [string, string]>> = {
  'christmas-village': ['rgba(70,100,170,0.28)', 'rgba(5,10,40,0.38)'],
  'winter-forest': ['rgba(70,100,170,0.28)', 'rgba(5,10,40,0.38)'],
  'ancient-ruins': ['rgba(25,60,15,0.32)', 'rgba(0,10,20,0.40)'],
  'japanese-village': ['rgba(40,35,60,0.30)', 'rgba(5,5,25,0.40)'],
  desert: ['rgba(120,60,30,0.30)', 'rgba(20,8,50,0.40)'],
  'crystal-cave': ['rgba(70,40,120,0.30)', 'rgba(15,5,45,0.42)'],
  'magic-forest': ['rgba(60,50,30,0.30)', 'rgba(5,10,35,0.42)'],
  'sakura-forest': ['rgba(40,60,20,0.30)', 'rgba(10,5,40,0.42)'],
  'autumn-forest': ['rgba(90,50,20,0.30)', 'rgba(15,5,30,0.42)'],
  'golden-cavern': ['rgba(60,70,130,0.30)', 'rgba(10,10,45,0.42)'],
  'tropical-beach': ['rgba(130,90,40,0.30)', 'rgba(20,10,60,0.42)'],
  'cyberpunk-city': ['rgba(20,20,70,0.35)', 'rgba(5,5,30,0.45)'],
  'new-york-city': ['rgba(90,60,60,0.30)', 'rgba(10,10,40,0.42)']
};

export const sceneShadowColor = (scene: string, mode: 'dark' | 'light') =>
  sceneShadowColors[scene]?.[mode === 'light' ? 0 : 1] ?? SHADOW_COLOR;
