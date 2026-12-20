const { createRequire } = require('node:module');
const path = require('node:path');
const process = require('node:process');

const webRequire = createRequire(path.resolve('apps/web/package.json'));
const sharp = createRequire(webRequire.resolve('next/package.json'))('sharp');
const size = 80;
const stride = size * size * 4;

async function frames(directory, action) {
  const file = path.join(directory, action + '.gif');
  const gif = sharp(file, { animated: true });
  const { format, width, pageHeight, pages, hasAlpha } = await gif.metadata();
  if (format !== 'gif' || width !== size || pageHeight !== size || pages !== 4 || !hasAlpha)
    throw new Error(`${file}: expected four transparent 80×80 GIF frames`);
  const data = await gif.ensureAlpha().raw().toBuffer();
  return Array.from({ length: 4 }, (_, i) => data.subarray(i * stride, (i + 1) * stride));
}

async function main(directory, output) {
  if (!directory || !output?.endsWith('.png') || process.argv.length !== 4)
    throw new Error(
      'Usage: node interaction-template.cjs <DIRECTORY_WITH_GIFS> <TEMP_TEMPLATE.png>'
    );
  const idle = await frames(directory, 'idle');
  const happy = await frames(directory, 'happy');
  const rows = [idle, happy, [idle[0], idle[1], happy[0], idle[3]]];

  // Center the union of the poses so jumps keep their height and stay inside their cells.
  let top = size;
  let bottom = -1;
  const layers = rows.flat().map((input, index) => {
    const visible = (alpha, i) => i % 4 === 3 && alpha > 0;
    const first = input.findIndex(visible);
    if (first < 0) throw new Error(`Empty frame in template cell ${index + 1}`);
    top = Math.min(top, Math.floor(first / (size * 4)));
    bottom = Math.max(bottom, Math.floor(input.findLastIndex(visible) / (size * 4)));
    return {
      input,
      raw: { width: size, height: size, channels: 4 },
      left: (index % 4) * size,
      top: Math.floor(index / 4) * size
    };
  });
  const offset = Math.floor((size - top - bottom - 1) / 2);
  for (const layer of layers) layer.top += offset;
  const width = 4 * size;
  const height = rows.length * size;
  const sheet = await sharp({ create: { width, height, channels: 4, background: '#0000' } })
    .composite(layers)
    .png()
    .toBuffer();
  await sharp(sheet)
    .resize({ width: width * 4, kernel: 'nearest' })
    .png()
    .toFile(output);
}

main(...process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
