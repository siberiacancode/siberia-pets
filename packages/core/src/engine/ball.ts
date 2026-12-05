// Ball physics for the scene.
export interface Ball {
  age: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}
export function advanceBall(b: Ball, w: number, h: number, r: number): Ball {
  let { x, y, vx, vy, age } = b;
  vy -= 0.6;
  x += vx;
  y += vy;
  const right = Math.max(r, w - r);
  const top = Math.max(r, h - r);
  if (x < r || x > right) {
    x = Math.max(r, Math.min(right, x));
    vx *= -0.9;
  }
  if (y < r) {
    y = r;
    vy = Math.abs(vy) * 0.9;
    vx *= 0.8;
    if (Math.abs(vy) < 1) vy = 0;
  }
  if (y > top) {
    y = top;
    vy = -Math.abs(vy) * 0.9;
  }
  return { x, y, vx, vy, age: age + 1 };
}
