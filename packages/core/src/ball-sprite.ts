// A fine 16 px sprite: plum contour and clustered cel shading match the anime pets.
const SIZE = 16;
const PALETTE = ['#353044', '#3f6950', '#579454', '#7dbb62', '#add77d', '#e3efba'];
const PIXELS = Array.from({ length: SIZE }, (_, y) =>
  Array.from({ length: SIZE }, (_, x) => {
    const distance = Math.hypot(x - 7.5, y - 7.5);
    if (distance > 7.7) return -1;
    if (distance > 6.7) return 0;
    // Small, deliberate highlight clusters instead of concentric circles.
    if ((y === 3 && x >= 5 && x <= 7) || (y === 4 && x >= 4 && x <= 5)) return 5;
    const light = (x - 5) ** 2 + (y - 4) ** 2;
    if (light < 12) return 4;
    if (light < 48) return 3;
    if (light < 100) return 2;
    return 1;
  })
);

/** Scale the fine sprite evenly; retain its contour at small scene sizes. */
export function ballGeometry(diameter: number) {
  return PIXELS.flatMap((row, y) =>
    row.flatMap((color, x) => {
      if (color < 0) return [];
      return [
        {
          left: (x * diameter) / SIZE,
          top: (y * diameter) / SIZE,
          width: diameter / SIZE,
          height: diameter / SIZE,
          backgroundColor: PALETTE[color]
        }
      ];
    })
  );
}
