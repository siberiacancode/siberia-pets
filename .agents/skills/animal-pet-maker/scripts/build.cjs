const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { sharp, image, raster, size } = require('./raster.cjs');
const standard = require('../assets/standard.json');
const [rigFile, reference, original, folder] = process.argv.slice(2);
assert(folder, 'Usage: node build.cjs rig.cjs idle.png original-folder output-folder');
const { pose, palette, title } = require(path.resolve(rigFile));
const output = path.resolve(folder);
assert(
  !output.startsWith(path.resolve('packages/assets')) && !output.startsWith(path.resolve(original))
);
fs.mkdirSync(output, { recursive: true });
const file = (name) => path.join(output, name);
const save = (name, data) => fs.writeFileSync(file(name), data);
const encode = (data) => 'data:image/png;base64,' + data.toString('base64');
const rgba = async (p) => sharp(p).ensureAlpha().raw().toBuffer();
const pixels = size * size;
function measure(data) {
  const opaque = new Set();
  for (let i = 0; i < pixels; i++) if (data[i * 4 + 3]) opaque.add(i);
  const indices = [...opaque],
    xs = indices.map((k) => k % size),
    ys = indices.map((k) => Math.floor(k / size));
  const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let components = 0;
  while (opaque.size) {
    components++;
    const stack = [opaque.values().next().value];
    while (stack.length) {
      const k = stack.pop();
      if (!opaque.delete(k)) continue;
      stack.push(k - size, k + size);
      if (k % size) stack.push(k - 1);
      if (k % size < size - 1) stack.push(k + 1);
    }
  }
  return { bounds, area: indices.length, components };
}
// Round cumulative time to GIF centiseconds so individual rounding errors cannot accumulate.
function delays(ms) {
  let elapsed = 0,
    previous = 0;
  return ms.map((value) => {
    elapsed += value;
    const next = Math.round(elapsed / 10) * 10;
    const d = next - previous;
    previous = next;
    return d;
  });
}
async function run() {
  const layers = pose('idle', 0, false);
  const idle = raster(layers, palette);
  const ref = await sharp(reference).metadata();
  assert(ref.width === size && ref.height === size, 'The frozen idle must be 100 by 100 pixels');
  const base = await rgba(reference);
  assert.equal(base.length, idle.length);
  const delta = Array.from({ length: pixels }, (_, i) => i).filter(
    (i) => idle.readUInt32BE(i * 4) !== base.readUInt32BE(i * 4)
  );
  assert.equal(delta.length, 0, 'Idle mismatch at ' + delta.slice(0, 8));
  const report = { size, ground: standard.ground, idleDiff: delta.length, actions: {} };
  const model = {
    title,
    palette,
    standard,
    layers: layers.map((l) => ({ name: l.name, cells: [...l.cells] }))
  };
  const preview = { title, actions: [], layers: [] };
  for (let i = 1; i <= layers.length; i++) {
    const png = await image(raster(layers.slice(0, i), palette))
      .png()
      .toBuffer();
    preview.layers.push({ name: layers[i - 1].name, url: encode(png) });
  }
  const atlas = Buffer.alloc(1200 * 800 * 4);
  for (const [rowIndex, row] of standard.rows.entries()) {
    const { name, ms, blinkCycles } = row;
    const frames = [],
      checks = [];
    for (const [i, key] of row.keys.entries()) {
      const versions = [];
      for (const blink of row.variants.includes(key) ? [false, true] : [false]) {
        const parts = pose(name, i, blink);
        const frame = raster(parts, palette);
        if (blink) assert(!frame.equals(versions[0]), name + ' missing blink');
        const metrics = measure(frame);
        const label = name + ' ' + i + ' ' + blink;
        assert.equal(metrics.components, 1, label + ' detached pixels');
        assert(metrics.bounds[3] <= standard.ground, label + ' below ground');
        if (['idle', 'walk', 'sleep', 'with_ball'].includes(name))
          assert.equal(metrics.bounds[3], standard.ground, label);
        if (blinkCycles)
          assert(
            frame.subarray(84 * size * 4).equals(idle.subarray(84 * size * 4)),
            label + ' sliding feet'
          );
        checks.push({ key, blink, ...metrics });
        versions.push(frame);
      }
      frames.push(versions);
      for (let y = 0; y < size; y++)
        versions[0].copy(
          atlas,
          ((rowIndex * size + y) * 1200 + i * size) * 4,
          y * size * 4,
          (y + 1) * size * 4
        );
    }
    const seq = [];
    for (let cycle = 0; cycle < (blinkCycles ? standard.blinkPeriod : 1); cycle++) {
      for (const versions of frames)
        seq.push(blinkCycles?.includes(cycle) && versions[1] ? versions[1] : versions[0]);
    }
    const delay = delays(seq.map((_, i) => ms[i % ms.length]));
    const gif = file(name + '.gif');
    await image(Buffer.concat(seq), size, size * seq.length, size)
      .gif({ delay, loop: 0, dither: 0, keepDuplicateFrames: true, effort: 5 })
      .toFile(gif);
    const decoder = sharp(gif, { animated: true });
    const meta = await decoder.metadata();
    assert.deepEqual(meta.delay, delay);
    const decoded = await decoder.ensureAlpha().raw().toBuffer();
    for (let j = 0; j < decoded.length; j += 4) {
      const expected = seq[Math.floor(j / (pixels * 4))].readUInt32BE(j % (pixels * 4));
      const actual = decoded[j + 3] ? decoded.readUInt32BE(j) : 0;
      if (actual !== expected) throw Error(name + ' GIF roundtrip pixel ' + j / 4);
    }
    const old = sharp(path.join(original, name + '.gif'), { animated: true });
    const source = await old.metadata();
    assert.equal(
      source.width,
      source.pageHeight ?? source.height,
      name + ' baseline must be square'
    );
    const strip = await old.ensureAlpha().raw().toBuffer();
    preview.actions.push({
      name,
      ms: delay,
      count: frames.length,
      oldMs: source.delay,
      oldSize: source.width,
      old: encode(await image(strip, source.width, source.height).png().toBuffer()),
      frames: encode(
        await image(decoded, size, size * seq.length)
          .png()
          .toBuffer()
      )
    });
    report.actions[name] = { frames: seq.length, ms: delay.reduce((a, b) => a + b), checks };
    console.log(name, frames.length, seq.length);
  }
  save('model.json', JSON.stringify(model));
  save('report.json', JSON.stringify(report, null, 2));
  await image(atlas, 1200, 800).png().toFile(file('atlas.png'));
  const template = fs.readFileSync(path.join(__dirname, '../assets/compare.html'), 'utf8');
  save(
    'index.html',
    template.replace(/['"]__PET_DATA__['"]/, () =>
      JSON.stringify(preview).replaceAll('<', '\\u003c')
    )
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
