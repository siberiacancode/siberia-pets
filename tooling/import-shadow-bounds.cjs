const fs = require('node:fs');
const path = require('node:path');
const process = require('node:process');
const vm = require('node:vm');

const ts = require(`${process.cwd()}/node_modules/typescript`);
const { createRequire } = require('node:module');
// Reuse Next.js's image tooling. Run from the repository root after changing sprites.
const webRequire = createRequire(path.resolve('apps/web/package.json'));
const sharp = createRequire(webRequire.resolve('next/package.json'))('sharp');
const cache = new Map();
function load(file) {
  const abs = path.resolve(file);
  if (cache.has(abs)) return cache.get(abs).exports;
  const mod = { exports: {} };
  cache.set(abs, mod);
  vm.compileFunction(
    ts.transpileModule(fs.readFileSync(abs, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText,
    ['require', 'exports', 'module']
  )((id) => load(`${path.resolve(path.dirname(abs), id)}.ts`), mod.exports, mod);
  return mod.exports;
}

// Left-facing sprites are mirrored around the canvas centre. Measure the reach
// from that centre to the outer edge of the last opaque pixel in each frame.
async function frameReaches(file) {
  const { data, info } = await sharp(`packages/assets/${file}`, { animated: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const stride = info.width * (info.pageHeight ?? info.height);
  const edges = Array.from({ length: info.pages ?? 1 }).fill(0);
  for (let i = 0; i < info.width * info.height; i++) {
    if (data[i * 4 + 3] <= 64) continue;
    const frame = Math.floor(i / stride);
    edges[frame] = Math.max(edges[frame], (i % info.width) + 1);
  }
  return edges.map((edge) => edge - info.width / 2);
}

(async () => {
  const { catalog } = load('packages/core/src/catalog.ts').createCatalog((p) => p);
  const rows = [];
  const walls = [];
  for (const species of catalog) {
    const { data, info } = await sharp(`packages/assets/${species.idle}`)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let x0 = info.width;
    let x1 = -1;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++)
        if (data[(y * info.width + x) * 4 + 3] > 64) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
        }
    rows.push(
      `  '${species.id}': [${Math.max(1, x1 - x0 + 1)}, ${Math.max(info.width, info.height)}]`
    );
    const { walk, run, wallclimb, wallgrab } = species.frames;
    if (wallclimb && wallgrab) {
      // Keep every stride inside the scene and every grip in contact with the wall.
      const approach = Math.max(...(await frameReaches(walk)), ...(await frameReaches(run)));
      const grip = Math.min(...(await frameReaches(wallclimb)), ...(await frameReaches(wallgrab)));
      walls.push(`  '${species.id}': { approach: ${approach}, grip: ${grip} }`);
    }
  }
  fs.writeFileSync(
    'packages/core/src/shadow-bounds.ts',
    `// Visible width and canvas extent of each idle sprite, measured from its alpha channel.
export const shadowBounds: Record<string, readonly [number, number]> = {
${rows.join(',\n')}
};

// Reach from the sprite centre toward the wall in unscaled sprite pixels.
export const wallBounds: Partial<Record<string, { approach: number; grip: number }>> = {
${walls.join(',\n')}
};
`
  );
  process.stdout.write(`Measured ${rows.length} idle sprites and ${walls.length} wall climbers.\n`);
})();
