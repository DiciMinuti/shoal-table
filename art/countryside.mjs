import {
  box,
  clip,
  glow,
  group,
  line,
  linear,
  oval,
  path,
  pick,
  rand,
  stroke,
  TAU,
  wash,
  wobble,
} from './paint.mjs'

// Diffuse morning light from the upper left gives the nine plates the same air.
export function valley(horizon = 212) {
  box(0, 0, 480, 440, wash(0, horizon, '#638eac', '#b7c8c0', '#ffe2a1', '#fdd47e'))
  box(0, 0, 480, horizon, glow(107, 83, 205, '#fff2bb', '#ffe6ab00'))
  for (let i = 0; i < 18; i++) {
    const x = rand(-45, 510),
      y = rand(-6, horizon * 0.65),
      size = rand(16, 87)
    for (let n = 0; n < 50; n++) {
      const j = rand(-1, 1)
      oval(
        x + j * size,
        y + wobble(4) - rand(0, 1 - j * j) * size * 0.24,
        rand(0.06, 0.55) * size,
        rand(0.4, 4),
        pick('#fff2c241', '#ffedc337', '#fff8dc44', '#f4e3c533'),
        -0.06,
      )
    }
  }
  for (const [x, y, s] of [
    [351, 43, 1],
    [371, 50, 0.6],
    [386, 35, 0.76],
    [84, 85, 0.48],
  ]) {
    group(x, y, s, () => path('M-10 -4Q-4 -5 0 0Q3 -6 11 -7Q3 -4 0 3Q-3 -1 -10 -4', '#594834'))
  }
  for (let k = 0; k < 4; k++) {
    const y = horizon - 73 + k * 22
    let d = 'M-10 450'
    const peaks = []
    for (let x = -10; x <= 500; x += 4) {
      const z =
        y +
        Math.sin(x * 0.021 + k * 15) * 15 +
        Math.sin(x * 0.064 + k) * 4 +
        Math.sin(x * 0.009 - 1.6) * 19 +
        wobble(5)
      peaks.push([x, z])
      d += 'L' + x + ' ' + z
    }
    path(
      d + 'V460Z',
      wash(
        y - 25,
        y + 40,
        ...[
          ['#a89c83', '#f1cd92'],
          ['#687d78', '#b4ab7f'],
          ['#627a62', '#a1a460'],
          ['#626735', '#b7b64c'],
        ][k],
      ),
    )
    for (const [x, z] of peaks) {
      if (k < 2) stroke(x, z, x + rand(-32, 0), z + rand(2, 30), '#f8deb429', rand(2, 7))
      else oval(x, z, rand(1, 4), rand(1, 4), k === 2 ? '#657957' : '#696f40')
    }
  }
  // Hedgerows, alternating pasture and cut fields.
  box(0, horizon + 22, 480, 422 - horizon, wash(horizon + 22, 450, '#babe55', '#858838', '#565426'))
  for (let r = 0; r < 4; r++) {
    const y = horizon + r * 16
    path(
      'M-3 ' + (y + 10) + 'q215 -52 510 4v36h-510Z',
      wash(
        y - 10,
        y + 28,
        ...[
          ['#a6a945', '#d7c763'],
          ['#747922', '#a7aa41'],
          ['#d39b37', '#fed271'],
          ['#9d932b', '#76752f'],
        ][r],
      ),
    )
    for (let x = -1; x <= 480; x += 2) {
      const z = y + 10 - Math.sin((x / 510) * Math.PI) * 25 + (x / 510) * 5
      stroke(x, z + wobble(2), x + rand(-12, 10), z + rand(5, 13), '#ffe48e37', rand(1, 3))
      if (Math.cos(x / 31 + r * 56) > -0.03)
        oval(x, z, rand(1, 4), rand(1, 5), pick('#5a622b', '#7b8032', '#494f29'))
    }
  }
}
const tones = {
  oak: ['#23281c', '#343a1e', '#51541b', '#737124', '#9f952f', '#c4b33c', '#e4d76e'],
  light: ['#352e1b', '#4f5318', '#767527', '#999223', '#c1ac27', '#e5c34c', '#ffda7e'],
  dark: ['#151c1c', '#1f2c21', '#333e23', '#4f5927', '#6a722a', '#979438', '#bec15c'],
  far: ['#464b26', '#555b29', '#707235', '#8c8a31', '#a69b3c', '#b9ac53', '#ddce6c'],
}
export function cluster(x, y, r, style = 'oak', detail = 1) {
  const shades = tones[style]
  oval(x, y, r, r * 0.75, shades[0], -0.15)
  const amount = detail === 0 ? 8 : 20
  for (let k = 0; k < amount; k++) {
    const a = rand(0, TAU),
      l = rand(0.24, 1)
    const dx = Math.cos(a) * r * l,
      dy = Math.sin(a) * r * 0.83 * l
    const w = r * rand(0.29, 0.57)
    const shade = Math.round(
      Math.max(0, Math.min(3, 1.2 - (0.9 * dx) / r - (1.4 * dy) / r + rand(-1, 1))),
    )
    oval(x + dx, y + dy, w, w * 0.8, shades[shade], rand(-0.45, 0.45))
    for (let j = 0; j < (detail === 0 ? 4 : 24); j++) {
      const t = rand(0, TAU),
        s = rand(0.28, 1.14),
        px = Math.cos(t) * s,
        py = Math.sin(t) * s
      const c = Math.min(
        6,
        Math.max(0, shade + Math.round(0.7 - px * 0.8 - py * 1.6 + rand(-0.95, 1.15))),
      )
      oval(
        x + dx + w * px,
        y + dy + w * 0.8 * py,
        w * rand(0.09, 0.34),
        w * rand(0.035, 0.18),
        shades[c],
        rand(-1.26, 0.85),
      )
      if (detail && c >= 4)
        stroke(
          x + dx + w * px,
          y + dy + w * 0.8 * py,
          x + dx + w * px + rand(-2, 3),
          y + dy + w * 0.8 * py - rand(1, 2),
          shades[Math.min(6, c + 1)],
          rand(0.45, 1.6),
        )
    }
  }
}
export function oak(x, y, size, style = 'oak') {
  group(x, y, size, () => {
    const b = style === 'far' ? '#524225' : '#3c281c'
    path(
      'M-23 4Q-10 -3 -12 -39L-21 -114L5 -135Q5 -101 11 -89Q-1 -38 11 -10L33 8L10 6L-1 -1Z',
      linear(-13, -3, 10, -3, '#937040', '#49301f', '#291f17', '#553c22'),
    )
    for (let i = 0; i < 16; i++) {
      const u = rand(-12, 8)
      line(
        'M' + u + ' -5q-5 -43 -3 -79',
        pick('#985f3266', '#231f1788', '#dc945733'),
        rand(0.4, 2.4),
      )
    }
    const ends = []
    function limb(x, y, a, l, w, n) {
      const dx = Math.cos(a) * l,
        dy = Math.sin(a) * l
      const nx = x + dx,
        ny = y + dy
      const bend = wobble(l * 0.18)
      const d =
        'M' + x + ' ' + y + 'q' + (dx * 0.5 + bend) + ' ' + (dy * 0.5 - bend) + ' ' + dx + ' ' + dy
      line(d, b, w)
      if (w > 1.3) group(-0.6 * w * 0.5, -w * 0.44, 1, () => line(d, '#a37b45', w * 0.19))
      if (n === 0) {
        ends.push([nx, ny])
        return
      }
      limb(nx, ny, a - rand(0.25, 0.95), l * rand(0.5, 0.8), w * 0.56, n - 1)
      limb(nx, ny, a + rand(0.22, 0.91), l * rand(0.46, 0.79), w * 0.6, n - 1)
    }
    for (const [nx, ny, a, l, w, n] of [
      [-5, -54, -2.61, 64, 11, 3],
      [-1, -55, -0.56, 55, 14, 3],
      [-3, -92, -2, 55, 14, 3],
      [-8, -81, -1.23, 63, 12, 3],
      [-10, -103, -1.7, 85, 11, 2],
    ])
      limb(nx, ny, a, l, w, n)
    ends.sort((a, b) => a[1] - b[1])
    for (const [nx, ny] of ends) {
      cluster(nx, ny, rand(14, 32), style, size < 0.41 ? 0 : 1)
    }
    for (let i = 0; i < 11; i++)
      cluster(wobble(55), rand(-178, -110), rand(14, 29), style, size < 0.41 ? 0 : 1)
  })
}

export function verge(x, y, length, height, flowers = false) {
  for (let i = 0; i < length * 1.7; i++) {
    const xx = rand(x, x + length),
      z = y + wobble(height * 0.15)
    const h = rand(0.1, 1.2) * height
    const end = xx + wobble(0.36 * h) - h * 0.22
    stroke(
      xx,
      z,
      end,
      z - h,
      pick('#3b4121', '#736827', '#b99b34', '#7e812b', '#c4b950', '#3e491b', '#e2c156'),
      rand(0.4, height * 0.066),
    )
    if (flowers && rand() < 0.1) {
      const c = pick('#ffdc73', '#ffe7a0', '#fffde8', '#ce3112', '#ff5717')
      oval(
        end,
        z - h,
        (rand(1, 3) * height) / 27,
        (rand(0.7, 2.2) * height) / 27,
        c,
        rand(-0.9, 0.9),
      )
      oval(end - 1, z - h - 1, height * 0.037, height * 0.046, '#fff2bb')
    }
  }
}

export function track(d, x1, y1, x2, y2) {
  const shape = path(d, linear(x1, y1, x2, y2, '#bf954f', '#ffe396', '#ca8f43', '#f2ca78'))
  clip(shape, () => {
    for (let j = 0; j < 3900; j++) {
      const x = rand(0, 480),
        y = rand(148, 444)
      const l = rand(1, 12) * (y / 330) ** 2
      stroke(
        x,
        y,
        x + l,
        y + wobble(l * 0.17),
        pick('#af783850', '#88562d44', '#ffecad91', '#7d452d39', '#ffe2a182'),
        rand(0.4, 2.7),
      )
    }
  })
  line(d, '#78583199', 1.8)
  return shape
}

export function stakes(x, y, s, count) {
  group(x, y, s, () => {
    for (const h of [13, 25]) {
      stroke(0, -h, count * 35, -h + 6, '#41281b', 5)
      stroke(0, -h - 2, count * 35, -h + 4, '#c69c61', 1.6)
    }
    for (let j = 0; j <= count; j++) {
      let x = j * 35,
        y = (j / count) * 6
      const til = rand(-3, 4)
      stroke(x, y, x + til, y - 35, '#4a2d1f', 6)
      stroke(x - 2, y, x + til - 2, y - 35, '#c0945e', 1.7)
      oval(x + til, y - 35, 3.2, 1.2, '#ffd991')
    }
  })
}
