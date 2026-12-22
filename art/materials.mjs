// Tileable textures for the sky, card stock, wood rail and table.
// Card illustrations have a separate, offline pipeline in plates.mjs.
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'

let seed = 121155
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296 - 0.5
}
const tau = 2 * Math.PI
const { sin, cos } = Math
function tile(name, size, paint, quality) {
  const c = createCanvas(size, size)
  const ctx = c.getContext('2d')
  const im = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4
      const value = paint((tau * x) / size, (tau * y) / size)
      im.data[offset] = im.data[offset + 1] = im.data[offset + 2] = value
      im.data[offset + 3] = 255
    }
  }
  ctx.putImageData(im, 0, 0)
  writeFileSync(
    new URL('../public/art/' + name + '.webp', import.meta.url),
    c.toBuffer('image/webp', quality),
  )
}
tile('paper', 256, () => 128 + (random() + random() + random()) * 79, 89)
tile(
  'weave',
  288,
  (x, y) =>
    128 + (random() + random()) * 53 + sin(x * 60 + y * 30) * 16 + cos(x * 30 - y * 60) * 24,
  88,
)
tile(
  'wood',
  640,
  (x, y) => {
    const t =
      y + 0.028 * sin(x * 2 + 3 * sin(y)) + 0.012 * cos(x - y * 9) + 0.005 * sin(x * 3 + y * 17)
    return (
      128 +
      18 * sin(9 * t) +
      9 * sin(22 * t + x) +
      8 * sin(66 * t) +
      7 * cos(140 * t) +
      7 * sin(162 * t + x * 2) +
      20 * (random() + random()) +
      13 * cos(y * 3)
    )
  },
  78,
)
const icon = createCanvas(180, 180)
icon
  .getContext('2d')
  .drawImage(
    await loadImage(fileURLToPath(new URL('../src/art/mark.svg', import.meta.url))),
    0,
    0,
    180,
    180,
  )
writeFileSync(new URL('../public/art/icon.png', import.meta.url), icon.toBuffer('image/png'))
