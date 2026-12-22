// Tiny offline painting kit. Coordinates refer to a 480 × 440 picture.
// The 2× originals are baked into the app. No drawing library runs on a phone.
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { mkdirSync, writeFileSync } from 'node:fs'

export const TAU = Math.PI * 2
export let ctx
let seed
const scale = 2
const dest = new URL('../public/art/cards/', import.meta.url)
export function rand(min = 0, max = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return min + ((max - min) * seed) / 4294967296
}
export const pick = (...values) => values[Math.floor(rand(0, values.length))]
export const wobble = (amount) => (rand() + rand() + rand() - 1.5) * amount
export function group(x, y, s, fn, angle = 0, sy = s) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(s, sy)
  fn()
  ctx.restore()
}
export function path(d, fill, stroke, width = 1) {
  const p = typeof d === 'string' ? new Path2D(d) : d
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(p)
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(p)
  }
  return p
}
export const line = (d, stroke, width = 1) => path(d, null, stroke, width)
export function clip(d, fn) {
  ctx.save()
  ctx.clip(typeof d === 'string' ? new Path2D(d) : d)
  fn()
  ctx.restore()
}
export function stroke(x, y, x2, y2, c, w = 1) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
  ctx.strokeStyle = c
  ctx.lineWidth = w
  ctx.stroke()
}
export function oval(x, y, rx, ry, c, angle = 0) {
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU)
  ctx.fill()
}
export function box(x, y, w, h, fill) {
  ctx.fillStyle = fill
  ctx.fillRect(x, y, w, h)
}
function stops(brush, colors) {
  colors.forEach((value, i) =>
    Array.isArray(value)
      ? brush.addColorStop(...value)
      : brush.addColorStop(i / (colors.length - 1), value),
  )
  return brush
}
export const linear = (x1, y1, x2, y2, ...colors) =>
  stops(ctx.createLinearGradient(x1, y1, x2, y2), colors)
export const wash = (y1, y2, ...colors) => linear(0, y1, 0, y2, ...colors)
export const glow = (x, y, r, ...colors) =>
  stops(ctx.createRadialGradient(x, y, 0, x, y, r), colors)

// Low amplitude variations in pigment at four scales soften perfectly straight
// edges. Keep the line work intact on the helmets, wheat, figures and windows.
function pigment(w, h, amount) {
  const im = ctx.getImageData(0, 0, w, h),
    src = im.data.slice(),
    data = im.data
  const noise = Float32Array.from({ length: 256 * 256 }, () => rand(-1, 1))
  const at = (x, y) => noise[(x & 255) + 256 * (y & 255)]
  function value(x, y) {
    const u = Math.floor(x),
      v = Math.floor(y),
      a = x - u,
      b = y - v
    return (
      ((1 - a) * at(u, v) + a * at(u + 1, v)) * (1 - b) +
      ((1 - a) * at(u, v + 1) + a * at(u + 1, v + 1)) * b
    )
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const p = value((x + y * 0.3) / 14, y / 11),
        q = value(x / 5, (y - x * 0.25) / 4)
      const grain = value((x - y * 0.4) / 2.8, (y + x * 0.46) / 6)
      const variance =
        (p * 6 + q * 7 + grain * 8 + value(x / 57, y / 46) * 11 + wobble(13)) * amount
      const u = Math.min(w - 1, Math.max(0, x + Math.round((q * 2 + grain + wobble(1.3)) * amount)))
      const v = Math.min(h - 1, Math.max(0, y + Math.round((p * 1.6 - q + rand(-1, 1)) * amount)))
      const j = (v * w + u) * 4
      for (let n = 0; n < 3; n++) data[i + n] = src[i + n] * 0.27 + src[j + n] * 0.73 + variance
    }
  ctx.putImageData(im, 0, 0)
}

export function painting(name, initial, fn, w = 480, h = 440, amount = 1, folder = dest) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) return
  seed = initial
  const canvas = createCanvas(w * scale, h * scale)
  ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'
  fn()
  if (w === 480) {
    box(0, 0, w, h, glow(225, 183, 323, '#f9ca5c00', '#ad642108', '#23132873'))
  }
  pigment(canvas.width, canvas.height, amount)
  mkdirSync(folder, { recursive: true })
  writeFileSync(
    new URL(name + '.webp', folder),
    canvas.toBuffer('image/webp', name === 'paper' ? 76 : 83),
  )
}
