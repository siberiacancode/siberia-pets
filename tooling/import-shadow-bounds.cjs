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
(async () => {
  const { catalog } = load('packages/core/src/catalog.ts').createCatalog((p) => p);
  const rows = [];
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
  }
  fs.writeFileSync(
    'packages/core/src/shadow-bounds.ts',
    `// Visible width and canvas extent of each idle sprite, measured from its alpha channel.\nexport const shadowBounds: Record<string, readonly [number, number]> = {\n${rows.join(',\n')}\n};\n`
  );
  console.log('Measured', rows.length, 'idle sprites');
})();
