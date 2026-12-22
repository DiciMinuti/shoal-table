// Two rounded, solid dice. The table decides the values first. This renderer
// can only animate a given pair, so every player sees the same result.
import type { Dice } from '../table'
type V = [number, number, number]
type Facet = { vertices: V[]; normal: V; face?: number }
const { sin, cos, PI, max, min } = Math
const TAU = 2 * PI
const axes: V[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
const mul = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k]
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const norm = (a: V) => mul(a, 1 / Math.hypot(...a))
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

function rotation(x: number, y: number, z: number) {
  const a = cos(x),
    b = sin(x),
    c = cos(y),
    d = sin(y),
    e = cos(z),
    f = sin(z)
  return ([i, j, k]: V): V => {
    const u = c * i + d * (b * j + a * k),
      v = a * j - b * k
    return [e * u - f * v, f * u + e * v, c * (b * j + a * k) - d * i]
  }
}
const radius = 0.13,
  flat = 0.5 - radius
// A square centre, twelve quarter cylinders, and eight spherical octants.
// Each pip is projected from the local coordinate system of its own face.
function geometry(steps: number) {
  const patches: Facet[] = []
  const signs = [-1, 1]
  for (let i = 0; i < 3; i++) {
    const axis = axes[i],
      u = axes[(i + 1) % 3],
      v = axes[(i + 2) % 3]
    for (const a of signs) {
      const normal = mul(axis, a)
      const vertices = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([x, y]) => add(mul(normal, 0.5), add(mul(u, x * flat), mul(v, y * flat))))
      patches.push({ normal, vertices, face: i * 2 + (a > 0 ? 1 : 0) })
      for (const b of signs) {
        const edge = (t: number) => add(mul(u, a * cos(t)), mul(v, b * sin(t)))
        const center = add(mul(u, flat * a), mul(v, flat * b))
        const point = (k: number, t: number) =>
          add(add(center, mul(axis, k * flat)), mul(edge(t), radius))
        for (let n = 0; n < steps; n++) {
          const l = (n * PI) / (2 * steps),
            r = ((n + 1) * PI) / (2 * steps)
          patches.push({
            normal: edge((l + r) / 2),
            vertices: [point(-1, l), point(-1, r), point(1, r), point(1, l)],
          })
        }
      }
    }
  }
  for (const i of signs)
    for (const j of signs)
      for (const k of signs) {
        const center = mul([i, j, k], flat)
        const normal = (a: number, b: number): V => [
          i * cos(a) * sin(b),
          j * sin(a) * sin(b),
          k * cos(b),
        ]
        const point = (a: number, b: number) => add(center, mul(normal(a, b), radius))
        const s = PI / (2 * steps)
        for (let m = 0; m < steps; m++)
          for (let n = 0; n < steps; n++) {
            const a = m * s,
              b = n * s
            patches.push({
              normal: normal(a + s / 2, b + s / 2),
              vertices: [point(a, b), point(a + s, b), point(a + s, b + s), point(a, b + s)],
            })
          }
      }
  return patches
}
const detailed = geometry(10),
  moving = geometry(4)
const pips = ['', '5', '37', '357', '1379', '13759', '123789']
// Face pairs are -X/+X, -Y/+Y and -Z/+Z. Opposite sides sum to 7.
const spots = [4, 3, 5, 2, 6, 1]
const pose: V[] = [
  [0, 0, 0],
  [0, 0, 0],
  [PI / 2, 0, 0],
  [0, -PI / 2, 0],
  [0, PI / 2, 0],
  [-PI / 2, 0, 0],
  [PI, 0, 0],
]
const keyLight = norm([-0.43, -0.68, 1]),
  specular = norm([-0.3, -0.56, 1])
function pigment(n: V, red: boolean) {
  const light = max(0, dot(n, keyLight))
  const reflection = powShine(max(0, dot(n, specular)))
  const f = clamp(0.24 + 0.54 * light + 0.28 * n[2] + 0.16 * reflection)
  return red
    ? 'rgb(' +
        Math.round(91 + 147 * f + 17 * reflection) +
        ',' +
        Math.round(7 + 52 * f + 84 * reflection) +
        ',' +
        Math.round(5 + 35 * f + 67 * reflection) +
        ')'
    : 'rgb(' +
        Math.round(159 + 100 * f) +
        ',' +
        Math.round(100 + 142 * f + 18 * reflection) +
        ',' +
        Math.round(58 + 141 * f + 40 * reflection) +
        ')'
}
const clamp = (v: number) => min(1, max(v, 0))
const powShine = (l: number) => l ** 26
function die(
  ctx: CanvasRenderingContext2D,
  value: number,
  red: boolean,
  progress: number,
  side: number,
) {
  const dir = red ? 1 : -1
  const a = pose[value]
  const old = pose[red ? 3 : 5]
  const spin = 1 - (1 - progress) ** 2.23
  const tumble = rotation(
    old[0] + (a[0] - old[0] + 2 * TAU) * spin,
    old[1] + (a[1] - old[1] + dir * TAU) * spin,
    dir * TAU * spin,
  )
  const tilt = rotation(0.32, dir * 0.235, dir * 0.21)
  const rotate = (p: V) => tilt(tumble(p))
  const shown = (progress === 1 ? detailed : moving)
    .map((p) => ({ p, n: rotate(p.normal) }))
    .filter(({ n }) => n[2] > 0.001)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.15 / side
  for (const { p, n } of shown) {
    ctx.fillStyle = ctx.strokeStyle = pigment(n, red)
    ctx.beginPath()
    for (const vertex of p.vertices) {
      const [x, y] = rotate(vertex)
      ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  for (const { p, n } of shown) {
    if (p.face === undefined || n[2] < 0.025) continue
    const i = Math.floor(p.face / 2)
    const u = rotate(axes[(i + 1) % 3]),
      v = rotate(axes[(i + 2) % 3])
    for (const cell of pips[spots[p.face]]) {
      const j = Number(cell) - 1,
        x = (j % 3) - 1,
        y = Math.floor(j / 3) - 1
      const c = add(mul(n, 0.501), add(mul(u, x * 0.244), mul(v, y * 0.244)))
      const cr = spots[p.face] === 1 ? 0.108 : 0.079
      const angle = Math.atan2(n[0], -n[1])
      ctx.beginPath()
      ctx.ellipse(c[0], c[1], cr, cr * n[2], angle, 0, TAU)
      ctx.lineWidth = 0.014
      ctx.strokeStyle = red ? '#671419aa' : '#fff9e2'
      ctx.stroke()
      const shine = ctx.createLinearGradient(0, c[1] - cr, 0, c[1] + cr)
      shine.addColorStop(0, red ? '#b87a4a' : '#200e0a')
      shine.addColorStop(0.52, red ? '#ffebc2' : '#3e2018')
      shine.addColorStop(1, red ? '#fff9e5' : '#54281b')
      ctx.fillStyle = shine
      ctx.fill()
    }
  }
}

function jump(t: number) {
  const times = [0, 0.47, 0.755, 0.923, 1]
  for (let i = 1; i < times.length; i++) {
    if (t > times[i]) continue
    const duration = times[i] - times[i - 1]
    const dt = t - times[i - 1]
    return dt * (duration - dt) * 8.3
  }
  return 0
}

export function paint(ctx: CanvasRenderingContext2D, values: Dice, progress: number) {
  const { width: w, height: h } = ctx.canvas
  ctx.clearRect(0, 0, w, h)
  const size = w / 3.45
  for (const index of [0, 1]) {
    const dir = index * 2 - 1,
      t = clamp(progress * (index ? 1.09 : 1))
    const z = jump(t),
      drift = sin(t * PI) * 0.21
    const x = w * 0.5 + size * dir * (0.735 + drift)
    const y = h * 0.56 + size * dir * (0.052 + 0.06 * drift)
    ctx.save()
    ctx.translate(x + 0.04 * size, y + 0.38 * size)
    ctx.scale(size, size * 0.52)
    const shadow = ctx.createRadialGradient(0, 0, 0.03, 0, 0, 0.82)
    shadow.addColorStop(0, 'rgba(9,8,7,' + (0.78 - z * 0.74) + ')')
    shadow.addColorStop(0.6, 'rgba(9,8,7,' + (0.43 - z * 0.6) + ')')
    shadow.addColorStop(1, 'rgba(9,8,7,0)')
    ctx.fillStyle = shadow
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    ctx.save()
    ctx.translate(x, y - size * z * 0.85)
    ctx.scale(size * (1 + z * 0.14), size * (1 + z * 0.14))
    die(ctx, values[index], index === 1, t, size)
    ctx.restore()
  }
}
