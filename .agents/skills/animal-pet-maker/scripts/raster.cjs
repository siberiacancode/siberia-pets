const { createRequire } = require('node:module');
const path = require('node:path');
const sharp = createRequire(
  createRequire(path.resolve('apps/web/package.json')).resolve('next/package.json')
)('sharp');
const size = 100;
function raster(layers, palette) {
  const pixels = Buffer.alloc(size * size * 4);
  for (const layer of layers)
    for (const [index, key] of layer.cells) {
      if (
        !/^[0-9a-f]{6}$/i.test(palette[key]) ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= size * size
      )
        throw Error('Invalid cell in ' + layer.name);
      pixels.writeUInt32BE(parseInt(palette[key] + 'ff', 16), index * 4);
    }
  return pixels;
}
function image(data, width = size, height = size, pageHeight = height) {
  return sharp(data, { raw: { width, height, channels: 4, pageHeight } });
}
module.exports = { sharp, raster, image, size };
