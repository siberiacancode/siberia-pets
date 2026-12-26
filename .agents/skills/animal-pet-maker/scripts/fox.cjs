// Coordinates in the 100 px cell, facing right. Each part owns its occluded pixels.
const palette = {
  k: '281727',
  p: '482339',
  q: '673044',
  d: '923039',
  r: 'c73c20',
  o: 'ed571c',
  f: 'ff7825',
  a: 'ff9a39',
  h: 'ffc163',
  s: 'cf7662',
  t: 'f6af7a',
  w: 'ffe0b0',
  c: 'fff3d4',
  v: 'fffdf3',
  n: '180f21',
  e: 'ff9777',
  g: '446125',
  l: '86bc30',
  y: 'd7ef54',
  b: 'faffad'
};
const round = Math.round;
function layer(name, x = 0, y = 0) {
  const cells = new Map();
  function put(i, j, c) {
    const a = round(i + x),
      b = round(j + y);
    if (a < 0 || a >= 100 || b < 0 || b >= 100) throw Error(name + ' clipped ' + a + ',' + b);
    cells.set(b * 100 + a, c);
  }
  function oval(c, cx, cy, rx, ry) {
    for (let j = -ry; j <= ry; j++) {
      const w = round(rx * Math.sqrt(1 - (j / (ry + 0.35)) ** 2));
      for (let i = -w; i <= w; i++) put(cx + i, cy + j, c);
    }
  }
  function line(c, points, width = 0) {
    for (let i = 2; i < points.length; i += 2) {
      const [a, b, u, v] = points.slice(i - 2, i + 2),
        n = Math.max(1, Math.abs(a - u), Math.abs(b - v));
      for (let j = 0; j <= n; j++)
        oval(c, round(a + ((u - a) * j) / n), round(b + ((v - b) * j) / n), width, width);
    }
  }
  function poly(c, ...p) {
    const ys = p.filter((_, i) => i % 2);
    for (let j = Math.min(...ys); j <= Math.max(...ys); j++) {
      const hits = [];
      for (let a = 0; a < p.length; a += 2) {
        const b = (a + 2) % p.length;
        if (p[a + 1] > j != p[b + 1] > j)
          hits.push(round(p[a] + ((j - p[a + 1]) * (p[b] - p[a])) / (p[b + 1] - p[a + 1])));
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2)
        for (let k = hits[i]; k <= hits[i + 1]; k++) put(k, j, c);
    }
    line(c, [...p, p[0], p[1]]);
  }
  function outline(width = 2, color = 'k') {
    const copy = [...cells.keys()];
    for (const key of copy)
      for (let i = -width; i <= width; i++)
        for (let j = -width; j <= width; j++) {
          if (i * i + j * j > width * width + 1) continue;
          const a = (key % 100) + i,
            b = Math.floor(key / 100) + j;
          if (a < 0 || a >= 100 || b < 0 || b >= 100) throw Error(name + ' outline clipped');
          if (!cells.has(b * 100 + a)) cells.set(b * 100 + a, color);
        }
  }
  return { name, cells, put, oval, line, poly, outline };
}
function tail(tip, dy) {
  const t = layer('Хвост');
  t.poly(
    'd',
    5,
    46,
    15,
    45,
    24,
    48,
    31,
    54,
    36,
    64,
    43,
    69,
    41,
    77,
    32,
    80,
    22,
    78,
    15,
    73,
    11,
    67,
    9,
    57
  );
  t.poly('r', 6, 46, 17, 46, 26, 50, 33, 58, 36, 67, 40, 70, 34, 76, 23, 75, 15, 70, 11, 63);
  t.poly('o', 6, 46, 15, 45, 26, 50, 33, 58, 36, 66, 33, 65, 33, 70, 24, 72, 16, 68);
  t.poly('f', 7, 46, 16, 45, 24, 48, 30, 54, 33, 60, 28, 58, 28, 61, 23, 59, 19, 64);
  t.poly(
    't',
    5,
    46,
    15,
    45,
    24,
    48,
    27,
    51,
    24,
    51,
    26,
    55,
    22,
    55,
    22,
    60,
    18,
    59,
    16,
    64,
    13,
    62,
    12,
    65,
    9,
    57
  );
  t.poly('w', 5, 46, 15, 45, 24, 48, 22, 51, 23, 54, 19, 54, 18, 59, 15, 57, 13, 61, 10, 57);
  t.poly('c', 5, 46, 15, 45, 22, 47, 19, 49, 20, 51, 15, 50, 14, 54, 10, 52);
  t.line('a', [26, 51, 30, 55]);
  t.outline();
  // Each column shares one offset. Motion tapers to zero at the pelvis.
  const out = layer(t.name);
  for (const [key, c] of t.cells) {
    const x = key % 100,
      y = Math.floor(key / 100);
    out.put(x, y + dy + round(tip * Math.max(0, (40 - x) / 36) ** 1.55), c);
  }
  return out;
}
function leg(x, hip, dx, bottom, near, hind) {
  const l = layer((near ? 'Ближняя' : 'Дальняя') + (hind ? ' задняя' : ' передняя'));
  const heel = x + dx,
    ankle = bottom - 5,
    knee = x + round(dx * 0.52) + (hind ? 3 : -2),
    mid = bottom === 93 && dx === 0 ? (hind ? 81 : 82) : round((hip + ankle) / 2);
  const path = [x, hip, knee, mid, heel, ankle];
  l.line('k', path, 5);
  l.line(near ? 'r' : 'd', path, 3);
  l.line(near ? 'o' : 'r', [x, hip, knee, mid], 3);
  l.line(near ? 'p' : 'k', [knee, mid + 1, heel, ankle], 3);
  l.oval('k', heel + 1, bottom - 3, 5, 3);
  l.oval(near ? 'p' : 'n', heel + 1, bottom - 3, 4, 2);
  if (near) {
    l.oval(hind ? 'o' : 'w', x, hip, 5, 5);
    l.oval(hind ? 'o' : 't', x, hip + 2, 4, 3);
    l.line('q', [heel - 2, ankle, heel + 1, ankle]);
    l.put(heel + 3, bottom - 3, 'q');
  }
  return l;
}
function body(dy) {
  const b = layer('Корпус', 0, dy);
  b.oval('d', 50, 71, 20, 10);
  b.oval('r', 49, 69, 19, 11);
  b.oval('o', 48, 67, 16, 9);
  b.oval('f', 46, 64, 12, 6);
  b.line('a', [36, 62, 41, 59, 49, 59], 1);
  b.poly('o', 34, 64, 32, 71, 30, 73, 35, 72, 34, 77, 42, 72, 46, 64);
  b.poly(
    't',
    54,
    61,
    68,
    55,
    71,
    68,
    69,
    74,
    65,
    78,
    60,
    81,
    56,
    78,
    58,
    78,
    53,
    73,
    55,
    73,
    51,
    66
  );
  b.poly('w', 55, 62, 69, 60, 70, 68, 66, 75, 63, 78, 59, 74, 60, 74, 56, 69);
  b.poly('c', 57, 63, 70, 62, 68, 70, 64, 74, 64, 71, 60, 72);
  b.outline();
  return b;
}
function ear(near, twitch, x, y) {
  const a = layer(near ? 'Ближнее ухо' : 'Дальнее ухо', x, y),
    u = near ? 49 + twitch : 82 - twitch;
  if (near) {
    a.poly('p', u, 20, u + 3, 20, 63, 31, 65, 39, 52, 47, 49, 39, 48, 29);
    a.poly('r', 50, 28, 62, 32, 65, 39, 52, 46, 50, 39);
    a.poly('e', u + 2, 25, 61, 34, 53, 42, 51, 35);
    a.poly('w', u + 3, 27, 59, 34, 56, 34, 56, 38, 53, 37);
    a.poly('f', 51, 42, 54, 39, 53, 42, 62, 36, 60, 43);
  } else {
    a.poly('p', 67, 35, u - 2, 17, u, 17, 84, 29, 84, 42);
    a.poly('r', 69, 35, 81, 24, 83, 31, 84, 41);
    a.poly('e', 73, 34, u - 2, 23, 82, 34);
    a.poly('w', 75, 33, u - 2, 26, 80, 34);
  }
  a.outline();
  return a;
}
function face(x, y, closed, expression, twitch) {
  const h = layer('Голова', x, y);
  h.oval('r', 69, 49, 18, 16);
  h.poly(
    'r',
    53,
    43,
    48,
    49,
    51,
    49,
    46,
    54,
    53,
    57,
    50,
    58,
    62,
    64,
    72,
    66,
    83,
    62,
    90,
    56,
    89,
    51,
    85,
    46
  );
  h.oval('o', 70, 47, 16, 14);
  h.oval('f', 70, 44, 13, 11);
  h.poly('o', 51, 50, 60, 40, 65, 40, 59, 49, 54, 52);
  h.poly('a', 60, 38, 66, 33, 74, 33, 79, 36, 71, 35, 66, 38);
  h.line('h', [65, 35, 69, 34, 73, 34]);
  h.poly(
    't',
    49,
    54,
    57,
    52,
    62,
    49,
    70,
    53,
    81,
    49,
    89,
    51,
    90,
    56,
    83,
    62,
    72,
    66,
    63,
    64,
    54,
    59,
    58,
    59
  );
  h.poly(
    'w',
    52,
    54,
    59,
    51,
    65,
    51,
    70,
    53,
    81,
    49,
    89,
    51,
    90,
    56,
    83,
    62,
    73,
    64,
    62,
    61,
    56,
    57,
    61,
    57
  );
  h.poly('c', 59, 54, 65, 51, 71, 54, 81, 49, 89, 51, 90, 56, 83, 60, 75, 62, 68, 60, 69, 59);
  h.line('c', [63, 44, 66, 43], 1);
  h.line('w', [80, 42, 81, 42], 1);
  h.line('e', [58, 55, 61, 55], 1);
  h.outline();
  const eyes = layer('Глаза', x, y);
  for (const [ex, ey, rx] of [
    [67, 50, 3],
    [82, 48, 2]
  ]) {
    if (closed) eyes.line('k', [ex - rx, ey, ex, ey + 2, ex + rx, ey], 1);
    else if (expression === 'happy')
      eyes.line('k', [ex - rx, ey + 1, ex, ey - 2, ex + rx, ey + 1], 1);
    else {
      eyes.oval('n', ex, ey, rx, 4);
      eyes.line('q', [ex - 1, ey + 3, ex + 1, ey + 3]);
      eyes.oval('v', ex, ey - 2, 1, 1);
      eyes.put(ex + 1, ey + 1, 'w');
    }
  }
  const m = layer('Мордочка', x, y);
  m.oval('n', 90, 52, 3, 2);
  m.line('q', [89, 51, 91, 51]);
  if (expression === 'fall') {
    m.oval('k', 81, 58, 3, 3);
    m.oval('e', 81, 60, 2, 1);
  } else if (expression === 'happy') {
    m.oval('k', 81, 58, 4, 3);
    m.oval('e', 81, 60, 3, 2);
  } else m.line('p', [77, 57, 79, 59, 82, 59, 85, 57]);
  const layers = [ear(false, twitch, x, y), ear(true, twitch, x, y), h, eyes, m];
  if (expression === 'with_ball') {
    const ball = layer('Мяч', x, y);
    ball.oval('k', 86, 65, 9, 9);
    ball.oval('g', 86, 65, 7, 7);
    ball.oval('l', 86, 64, 7, 6);
    ball.oval('y', 85, 63, 6, 5);
    ball.line('b', [80, 62, 84, 63, 87, 66, 88, 70], 1);
    ball.line('v', [83, 60, 85, 60]);
    layers.push(ball);
  }
  return layers;
}
function asleep(i) {
  const rise = [0, 0, -1, -1, -2, -1, -1, 0][i],
    s = layer('Спина', 0, rise);
  s.oval('r', 43, 78, 27, 13);
  s.oval('o', 41, 76, 23, 12);
  s.oval('f', 39, 72, 17, 8);
  s.line('a', [26, 67, 35, 64, 44, 64], 1);
  s.outline();
  const paws = layer('Поджатые лапы');
  paws.oval('k', 60, 88, 24, 5);
  paws.oval('p', 73, 89, 9, 3);
  paws.oval('q', 75, 88, 5, 1);
  const curl = layer('Хвост');
  curl.poly(
    'r',
    19,
    70,
    13,
    76,
    12,
    84,
    17,
    90,
    29,
    91,
    45,
    91,
    52,
    89,
    48,
    84,
    39,
    80,
    28,
    79,
    24,
    74
  );
  curl.oval('o', 25, 82, 11, 8);
  curl.oval('f', 24, 80, 9, 6);
  curl.poly('t', 32, 80, 41, 81, 51, 86, 53, 90, 40, 91, 29, 90, 33, 87, 29, 86, 35, 83);
  curl.poly('c', 35, 81, 43, 82, 51, 87, 43, 87, 39, 89, 34, 87, 38, 85);
  curl.outline();
  return [s, paws, ...face(-5, 23, true, 'sleep', i === 4 ? 1 : 0), curl];
}
function pose(action, i, blink = false) {
  if (action === 'sleep') return asleep(i);
  const run = action === 'run',
    walk = action === 'walk',
    air = action === 'fall' || action === 'held';
  const wave = [0, 1, 2, 1, 0, -1, -2, -1][i];
  const dy = run
    ? [0, 1, 0, -2, -5, -4, -1, 1, 0, -2, -4, -2][i]
    : walk
      ? [0, 1, 1, 0, -1, -1][i % 6]
      : action === 'happy'
        ? [0, 1, 3, 1, -5, -10, -6, 0, 2, 1, 0][i]
        : air
          ? (action === 'fall' ? -7 : -3) + round(wave / 2)
          : [0, 0, -1, -1, -1, -1, 0, 0][i];
  const tip = run
    ? [3, 5, 4, 1, -3, -5, -6, -3, 0, 4, 6, 5][i]
    : walk
      ? [0, 2, 4, 5, 4, 2, 0, -2, -4, -5, -4, -2][i]
      : action === 'happy'
        ? [0, 5, 8, 2, -7, -9, -3, 6, 9, 4, 0][i]
        : wave * 2 + (air ? (action === 'held' ? 10 : -9) : 0);
  const legs = [35, 47, 59, 69].map((x, j) => {
    let dx = 0,
      bottom = 93;
    if (walk) {
      const phase = (i + [0, 6, 9, 3][j]) % 12;
      dx = [6, 4, 2, 0, -2, -4, -6, -5, -3, 0, 3, 5][phase];
      bottom -= [0, 0, 0, 0, 0, 0, 0, 1, 3, 5, 4, 2][phase];
    } else if (run) {
      const phase = (i + [0, 1, 6, 7][j]) % 12;
      dx = [9, 5, 0, -5, -9, -12, -11, -7, -2, 3, 8, 11][phase];
      bottom -= [0, 0, 0, 0, 2, 5, 8, 9, 8, 6, 5, 3][phase];
    } else if (air) {
      dx = (j < 2 ? -1 : 1) * (action === 'fall' ? 8 : 2) + wave;
      bottom += dy - (j % 2 ? 3 : 0);
    } else if (action === 'happy') {
      bottom += Math.min(0, dy);
      dx = dy < 0 ? (j < 2 ? -3 : 3) : 0;
    }
    return leg(x, (j < 2 ? 74 : 75) + dy, dx, bottom, j % 2 === 0, j < 2);
  });
  const hx = run ? 2 : air ? -1 : 0;
  const hy = dy + (run ? 2 : air ? -2 : action === 'happy' && dy < 0 ? -1 : 0);
  return [
    tail(tip, dy),
    legs[1],
    legs[3],
    body(dy),
    legs[0],
    legs[2],
    ...face(hx, hy, blink, action, i === 4 || i === 5 ? 1 : 0)
  ];
}
module.exports = { palette, pose, title: 'Рыжая лиса' };
