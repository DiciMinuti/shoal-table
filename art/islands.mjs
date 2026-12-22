// Painted relief tiles for Beacon Bay. A hexagon is 292 × 286 units, plus
// a transparent gutter for the surf. The light is always from upper left.
import {
  ctx,
  rand as r,
  pick,
  group,
  path,
  line,
  clip,
  stroke,
  oval,
  box,
  linear,
  wash,
  glow,
  painting,
  TAU,
} from './paint.mjs'
const folder = new URL('../public/art/bay/', import.meta.url)
const terrain = {
  wood: ['#b2bf48', '#719533', '#327a45', '#194f3c'],
  grain: ['#ffe48a', '#f7bc34', '#d78520', '#b86a15'],
  wool: ['#e2ed7c', '#b6d84a', '#86b938', '#558632'],
  clay: ['#fac275', '#eb8348', '#c95c35', '#973d2f'],
  ore: ['#b8c5bb', '#8996a0', '#677585', '#475367'],
  town: ['#ffe4a3', '#e6b369', '#ad8043', '#9b6a37'],
}
const poly = (points, fill, s, w) =>
  path('M' + points.map((p) => p.join(' ')).join('L') + 'Z', fill, s, w)
const dot = (x, y, size, color) => oval(x, y, size, size, color)
const hex =
  'M153 23Q160 20 167 23L300 89Q306 93 306 101V231Q306 239 299 243L167 309Q160 313 153 309L21 243Q14 239 14 231V101Q14 93 21 89Z'
const inner = (s, draw) =>
  group(160, 166, s, () => {
    ctx.translate(-160, -166)
    draw()
  })
function sand(kind) {
  const c = terrain[kind]
  for (const size of [1.092, 1.055, 1.03])
    inner(size, () => path(hex, '#84efe768', '#a7fff5bb', 1.8))
  group(0, 12, 1, () => path(hex, wash(186, 325, '#663919', '#7c492a', '#3e2d20'), '#3b4342', 2))
  group(0, 8, 1, () =>
    path(
      hex,
      linear(0, 0, 320, 0, '#dab36d', '#d5a25b', [0.5, '#956130'], [0.51, '#73462b'], '#a4733a'),
    ),
  )
  group(0, 4, 1, () => path(hex, '#c08038'))
  path(hex, linear(30, 40, 265, 280, '#fff5b4', '#f8ce81', '#ebb26f'), '#fff1c1', 3)
  clip(hex, () => {
    for (let i = 0; i < 1800; i++)
      oval(r(8, 312), r(18, 316), r(0.3, 2.1), r(0.2, 1.1), pick('#77450d3d', '#fffbd265'))
    inner(0.928, () => {
      path(hex, linear(0, 0, 220, 266, ...c))
      clip(hex, () => {
        for (let i = 0; i < 380; i++)
          oval(
            r(0, 320),
            r(0, 320),
            r(5, 35),
            r(2, 10),
            pick('#fff0a111', '#5739160e', '#f7bb500f'),
            r(-0.6, 0.6),
          )
        for (let i = 0; i < 840; i++) {
          const x = r(0, 320),
            y = r(10, 308)
          stroke(x, y, x + r(2, 7), y + r(-2, 1), pick('#3e210f23', '#fffaaf52'), r(0.7, 1.8))
        }
      })
      line(hex, '#5e3a2133', 4)
    })
    for (let i = 0; i < 75; i++) {
      const side = pick(1, -1),
        v = r(-1, 1)
      const x = 160 + side * (135 - Math.max(0, Math.abs(v) - 0.5) * 264) + r(-4, 4),
        y = 166 + v * 136
      oval(x + 2, y + 2, 4, 2, '#63350c45')
      oval(x, y, r(1, 4), r(1, 2.9), pick(c[2], c[3], c[1], c[0], '#fff4c4'))
    }
  })
}
function shadow(x, y, rx, ry, c = '#23182b50') {
  oval(x, y, rx, ry, c, 0.15)
}
function rock(x, y, s) {
  group(x, y, s, () => {
    shadow(4, 2, 12, 5)
    path('M-10 2L-8-7L0-10L10-6L12 3L1 6Z', '#575662')
    path('M-10 2L-8-7L0-10L5-4L1 6Z', '#a7a5a2')
    path('M-8-7L0-10L10-6L4-4L-5-3Z', '#f3e5bf')
    line('M-6 2L-5-4L-2-7', '#ffffff68', 1.3)
  })
}
function pine(x, y, s) {
  group(x, y, s, () => {
    shadow(14, 3, 23, 7, '#1027276b')
    box(-2, -22, 5, 26, '#58301f')
    const green = pick(
      ['#104a3a', '#236444', '#4b8940', '#93b544'],
      ['#0b3836', '#195443', '#327c50', '#68af51'],
      ['#0e4543', '#14655b', '#19835a', '#6eba5f'],
    )
    for (let i = 0; i < 4; i++)
      group(0, -6 - i * 13, 1 - i * 0.15, () => {
        const d = 'M-21-2Q-8-21-2-40L2-41Q7-21 22-3Q21 3 6 6L2 4Q-4 9-17 1Z'
        path(d, green[0], '#0b3d3053', 2)
        path('M-21-2Q-8-21 0-40L6-23L3-21L10-5L1-7L-6 4L-14-2Z', green[1])
        path('M-21-2Q-8-21 0-40L-2-16L-7-17L-8-10L-12-11Z', green[2])
        line('M-18-6L-11-16M-8-21L0-41', green[3], 2)
      })
  })
}
function oak(x, y, s) {
  group(x, y, s, () => {
    shadow(8, 2, 24, 7)
    line('M0 4L-1-25M0-8L13-24M-1-10L-13-24', '#5f3522', 4)
    for (const [x, y, size] of [
      [-12, -19, 13],
      [12, -22, 14],
      [1, -28, 18],
      [-6, -30, 12],
    ]) {
      const color = pick('#659d31', '#41863d', '#9da834')
      dot(x, y, size, glow(x - 6, y - 8, size * 1.6, '#ebd64e', color, '#22542d', '#193e32'))
      for (let j = 0; j < 20; j++) {
        const a = r(0, TAU),
          v = r(0, size * 0.9)
        dot(x + Math.cos(a) * v, y + Math.sin(a) * v, r(1, 3), pick('#fcf5734d', '#1436151c'))
      }
    }
  })
}
function cottage(x, y, s, roof = '#be3923') {
  group(x, y, s, () => {
    shadow(8, 1, 36, 9)
    path('M-24-25L14-34L29-17V3L-2 9L-24 0Z', '#fce0a2')
    path('M-2-12L29-17V3L-2 9Z', '#bd7e46')
    path('M-30-14L-15-39L0-13L-3-11L-16-30L-25-10Z', '#612b1b')
    path('M-30-16L-15-41L20-46L34-21L-1-12L-16-34L-26-12Z', roof)
    line('M-29-15L-15-41L19-46', '#ffe697', 3)
    line('M-15-40L-2-14L32-21', '#6c191692', 2.4)
    for (let j = 0; j < 4; j++)
      stroke(-9 + j * 8, -39 - j, 1 + j * 8, -18 - j * 1.6, '#6811154f', 2)
    path('M-20 1V-11L-12-9V5M4-7L11-9V-2L4 0M18-10L25-12V-5L18-3', '#513128')
    box(-18, -22, 6, 6, '#573620')
  })
}
function forest() {
  const creek = 'M108 60Q74 97 158 131T160 200Q92 217 201 276'
  line(creek, '#17363450', 28)
  line(creek, '#f3d87c', 20)
  line(creek, '#38b7b0', 13)
  line(creek, '#c7fcdb', 3)
  const trees = [
    [137, 82],
    [171, 88],
    [202, 98],
    [116, 107],
    [148, 115],
    [227, 119],
    [75, 125],
    [249, 133],
    [94, 145],
    [187, 146],
    [211, 151],
    [67, 163],
    [265, 167],
    [131, 168],
    [101, 183],
    [222, 188],
    [253, 197],
    [200, 202],
    [73, 207],
    [144, 206],
    [227, 218],
    [175, 234],
    [207, 251],
  ]
  for (const [x, y] of trees) (r() < 0.86 ? pine : oak)(x + r(-8, 8), y + r(-4, 6), r(0.66, 1.16))
  for (let i = 0; i < 3; i++) rock(151 + i * 13, 250 - r(-6, 6), r(0.5, 1))
}
function sheep(x, y, s) {
  group(x, y, s, () => {
    shadow(5, 1, 17, 5)
    for (const k of [-12, -6, 4, 11]) stroke(k, -10, k, 0, '#3a2531', 3.3)
    oval(0, -13, 17, 12, '#b68a65')
    for (const [x, y] of [
      [-12, -14],
      [0, -19],
      [9, -14],
      [-4, -11],
    ])
      dot(x, y, 8, glow(x - 4, y - 6, 14, '#fffcdc', '#fff7cc', '#daba8c'))
    oval(-16, -11, 6, 8, '#412531', -0.4)
    oval(-12, -14, 5, 2, '#291825')
    dot(-18, -13, 1.6, 'white')
  })
}
function pasture() {
  inner(0.92, () =>
    clip(hex, () => {
      for (const [x, y, c] of [
        [60, 185, '#85bd40'],
        [225, 208, '#75a73a'],
        [110, 280, '#92bc35'],
      ])
        oval(x, y, 170, 77, wash(y - 76, y - 12, '#e1ea74', c), -0.15)
      for (let i = 0; i < 560; i++) {
        const x = r(10, 300),
          y = r(40, 290)
        stroke(x, y, x + r(-2, 3), y - r(1, 6), pick('#dee964', '#31591b61', '#437d2b88'), 1.4)
        if (r() < 0.1) dot(x, y - 5, r(1, 2.8), pick('#ffdc45', '#ffffdf'))
      }
    }),
  )
  oak(152, 101, 1.32)
  cottage(198, 112, 0.78)
  oak(233, 123, 0.69)
  const fence = [
    [45, 154],
    [69, 145],
    [93, 136],
    [117, 127],
    [146, 133],
  ]
  for (const [j, [x, y]] of fence.entries()) {
    if (j) {
      const [x0, y0] = fence[j - 1]
      stroke(x0, y0 - 7, x, y - 7, '#945320', 5)
      stroke(x0, y0 - 10, x, y - 10, '#f7cb6b', 2)
    }
    stroke(x, y, x, y - 17, '#61431f', 5)
  }
  for (const [x, y, s] of [
    [144, 157, 0.83],
    [196, 171, 1.12],
    [104, 188, 0.95],
    [150, 202, 1.34],
    [232, 212, 0.73],
  ])
    sheep(x + r(-6, 7), y + r(-6, 6), s)
}
function mill(x, y, s) {
  group(x, y, s, () => {
    shadow(13, 1, 44, 12)
    path(
      'M-26 0L-14-68H15L27 0Q0 15-26 0',
      linear(-29, 0, 25, 0, '#b6874e', '#ffefc9', '#ffde93', '#a26a43'),
      '#87502c',
      2,
    )
    path('M-22-66Q-19-84 0-96Q20-85 21-66Q1-56-22-66', '#b33824', '#782e1a', 2)
    path('M-20-67Q-15-86 0-94L-8-65', '#f47527')
    path('M-7 6V-12Q0-26 7-12V6M-12-28V-38H-5V-28', '#632f20')
    group(-6, -56, 1, () => {
      for (let j = 0; j < 4; j++)
        group(
          0,
          0,
          1,
          () => {
            path('M0-16V-59L15-56L8-16Z', '#fff7d1', '#713923', 2.4)
            line('M0 0V-62M0-26H8M0-36H10M0-46H12', '#764021', 2.5)
          },
          Math.PI * 0.2 + Math.PI * 0.5 * j,
        )
      dot(0, 0, 6, '#75361a')
    })
  })
}
function wheat() {
  inner(0.92, () =>
    clip(hex, () => {
      for (let j = -5; j < 11; j++) {
        const y = j * 19 + 90
        line('M-8 ' + y + 'Q127 ' + (y + 65) + ' 324 ' + (y - 47), '#ac5f18bb', 6)
        for (let i = 0; i < 116; i++) {
          const t = r(),
            x = -8 + 270 * t + 62 * t * t,
            py = y + 130 * t - 177 * t * t + r(0, 9)
          stroke(
            x,
            py,
            x + r(1, 7),
            py - r(5, 13),
            pick('#f9ad1b', '#ffe989', '#e69719', '#ffdb39', '#fbc858'),
            r(1, 3),
          )
        }
      }
      line('M194 110Q100 154 175 185T122 314', '#c0782e', 23)
      line('M194 110Q100 154 175 185T122 314', '#f5ce75', 16)
    }),
  )
  for (const [x, y, s] of [
    [85, 127, 0.56],
    [108, 132, 0.72],
    [235, 140, 0.8],
    [262, 146, 0.49],
  ])
    oak(x, y, s)
  cottage(216, 130, 0.65)
  mill(159, 132, 0.82)
  for (const [x, y] of [
    [85, 169],
    [214, 183],
    [177, 224],
    [238, 218],
  ]) {
    shadow(x + 4, y, 20, 7)
    path(
      'M' + (x - 16) + ' ' + y + 'q12-21 13-38l6 0q1 18 14 36q-15 9-33 2',
      linear(x - 14, y, x + 14, y, '#b96712', '#ffe871', '#dc8517', '#84410e'),
    )
    stroke(x - 7, y - 23, x + 8, y - 23, '#8e4518', 3)
  }
}
function mountain(x, y, s) {
  group(x, y, s, () => {
    shadow(20, 0, 66, 21)
    const shape =
      'M-81 0L-60-37L-44-44L-34-72L-23-76L-5-128L7-140L35-82L45-78L61-36L84-6L33 13L4 7L-27 19Z'
    path(shape, linear(-77, -40, 79, -8, '#918992', '#d3c7b1', '#647381', '#354358', '#283044'))
    clip(shape, () => {
      path('M7-142L2-87L-15-52L-10-25L-29 21L5 10L32-10L22-66Z', '#455571')
      path('M7-142L2-87L-44-44L-55-41L-17-106Z', '#f4e3bf')
      path('M-80 0L-37-65L-44-34L-28-33L-39-22L-46 5Z', '#b9ac9d')
      path('M27-86L54-49L74 0L53-19L41-48L46-18Z', '#192d49')
      path('M-20 1L12-58L6-23L21-33L-7-2Z', '#728499')
      path(
        'M-62-57L-42-67L-47-49L-8-94L-10-82L-5-77L-25-49L5-73L13-92L22-62L27-72L60-36L42-78L10-159L-7-154Z',
        '#c6d9e8',
      )
      path('M-62-37L-45-83L8-145L32-86L22-90L14-105L4-110L2-96L-21-66L-20-79L-39-62Z', '#fffbea')
      for (let j = 0; j < 90; j++) {
        const px = r(-73, 69),
          py = r(-111, 15)
        stroke(px, py, px + r(1, 8), py - r(2, 13), pick('#d8eaf048', '#12223442'), r(0.7, 3))
      }
    })
  })
}
function crags() {
  mountain(103, 158, 0.76)
  mountain(211, 159, 0.78)
  mountain(157, 181, 1.04)
  mountain(224, 195, 0.57)
  mountain(89, 192, 0.51)
  for (const [x, y] of [
    [48, 194],
    [73, 208],
    [130, 215],
    [260, 197],
    [240, 218],
    [222, 210],
    [195, 236],
  ])
    pine(x, y, r(0.39, 0.69))
  for (let i = 0; i < 16; i++) rock(r(107, 201), r(195, 237), r(0.3, 1.1))
  path('M119 186Q142 130 164 186L150 195L124 191Z', '#30313c')
  line('M127 191V169H155V191', '#ffc36a', 7)
  line('M116 185L122 182M159 185L165 182', '#ffc36a', 3)
  for (const n of [127, 153]) stroke(n, 186, n - 12, 219, '#482b21', 4)
  for (let i = 0; i < 5; i++)
    stroke(123 - i * 3, 193 + i * 6, 151 - i * 3, 193 + i * 6, '#ac6e39', 3)
}
function mesa(x, y, s) {
  group(x, y, s, () => {
    shadow(9, 0, 42, 12)
    for (let j = 0; j < 3; j++) {
      group(0, -j * 24, 1 - j * 0.16, () => {
        path(
          'M-47-5L-40-29L30-29L44-7L27 6L-16 9Z',
          linear(
            -42,
            0,
            46,
            -7,
            '#f49346',
            '#dc5f2d',
            [0.32, '#d34821'],
            [0.33, '#af391e'],
            [0.67, '#9b3320'],
            '#682429',
          ),
        )
        line('M-45-10L-15 0L29-2L41-12', '#ffce7e5c', 2)
        path('M-40-29L-19-40L14-39L30-29L21-19L-15-16Z', '#f59345', '#ffb960', 3)
        for (let k = 0; k < 12; k++) {
          const a = r(-30, 20)
          stroke(a, -15, a - 2, 3, pick('#5e1c174d', '#faca6644'), r(1, 4))
        }
      })
    }
  })
}
function brickworks() {
  line('M47 176Q98 114 157 166T282 161', '#f9b863', 24)
  mesa(78, 155, 0.78)
  mesa(133, 124, 0.8)
  mesa(207, 133, 0.99)
  mesa(246, 164, 0.67)
  pine(53, 169, 0.61)
  oak(159, 158, 0.73)
  pine(176, 143, 0.51)
  cottage(216, 195, 0.98, '#823922')
  group(104, 199, 0.85, () => {
    shadow(5, 2, 36, 13)
    path(
      'M-38 0Q-28-32-14-36L-13-65H13L14-36Q31-31 38 0Q0 22-38 0',
      linear(-29, 0, 36, 0, '#ffd57b', '#dc6730', '#743325'),
    )
    oval(0, -65, 15, 6, '#793420')
    line('M-12-52H13M-10-40H13M-24-25L25-25', '#ffc86e', 3)
    path('M-17 8V-6Q-1-26 13-6V10Z', '#431e24')
    path('M-11 6Q-15-6-4-9Q-6-3 5-11Q13 1 4 7Z', '#ff9714')
  })
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 3; i++)
      group(124 + 23 * i + (j % 2) * 9, 240 - 11 * j, 1, () => {
        path('M0 0H20V10H0Z', '#ad3c21')
        path('M0 0L11-8H31L20 0Z', '#ffae5d')
        path('M20 0L31-8V1L20 10Z', '#71201a')
      })
  oak(213, 229, 0.67)
}
function port() {
  inner(0.92, () =>
    clip(hex, () => {
      path(
        'M-2 154Q64 154 134 196Q196 229 322 165V312H0Z',
        wash(152, 284, '#295677', '#22a6ab', '#4edbc6'),
      )
      for (let j = 0; j < 180; j++) {
        const x = r(20, 300),
          y = r(209, 304)
        stroke(x, y, x + r(5, 21), y, pick('#c4ffffb6', '#21919e80'), r(0.8, 2))
      }
    }),
  )
  for (const [x, y, s] of [
    [66, 148, 0.66],
    [98, 138, 0.98],
    [122, 149, 0.67],
    [215, 134, 0.8],
    [255, 154, 0.72],
  ])
    oak(x, y, s)
  for (const [x, y, s] of [
    [121, 117, 0.75],
    [179, 103, 0.72],
    [214, 132, 0.78],
    [71, 161, 0.68],
    [110, 174, 0.87],
    [217, 179, 1.08],
    [252, 168, 0.64],
  ])
    cottage(x, y, s, pick('#db5225', '#95372a', '#b13d24'))
  group(159, 179, 1, () => {
    shadow(3, 0, 40, 9)
    path(
      'M-29 0L-13-101H14L29 0Q0 12-29 0Z',
      linear(-29, 0, 28, 0, '#b17f53', '#fff8d9', '#e9c985', '#aa6331'),
    )
    path(
      'M-23-32L-20-54L21-54L25-32Q0-25-23-32',
      linear(-24, 0, 23, 0, '#f67926', '#dd3120', '#8a281d'),
    )
    box(-17, -104, 34, 25, '#4b2734')
    box(-12, -101, 10, 19, '#fffdae')
    box(1, -101, 10, 19, '#f2a521')
    line('M-23-80H23', '#673421', 7)
    path('M-21-105L0-124L22-105Z', '#ad291c', '#6a2616', 2)
    box(-5, -19, 10, 23, '#4c2922')
    dot(-5, -94, 32, glow(-5, -94, 32, '#fffbbd99', '#ffe23100'))
  })
  for (let j = 0; j < 2; j++)
    group(
      68 + j * 158,
      185 + j * 8,
      1,
      () => {
        for (let k = 0; k < 9; k++) {
          box(-10, k * 5, 25, 4.9, '#69401d')
          box(-10, k * 5, 25, 3.8, '#e6a759')
        }
        for (const x of [-11, 15]) dot(x, 42, 4, '#814727')
      },
      j * 0.5 - 0.25,
    )
  for (const [x, y] of [
    [114, 228],
    [176, 254],
    [193, 222],
  ]) {
    group(x, y, 0.76, () => {
      shadow(4, 4, 22, 4)
      path('M-20-4L25-4L17 4H-11Z', '#623522')
      line('M0 0V-39', '#5d3b25', 2.1)
      path('M-2-9V-38L-20-9ZM3-10V-31L17-10Z', '#fff3c8')
    })
  }
}
const scenes = {
  wood: forest,
  wool: pasture,
  grain: wheat,
  ore: crags,
  clay: brickworks,
  town: port,
}
for (const [i, [kind, paint]] of Object.entries(scenes).entries()) {
  for (let j = 0; j < (kind === 'town' ? 1 : 2); j++) {
    painting(
      kind + j,
      1101 + i * 31 + j * 113,
      () => {
        sand(kind)
        if (j === 0) paint()
        else group(320, 0, -1, paint, 0, 1)
        inner(0.925, () =>
          clip(hex, () =>
            box(0, 0, 320, 323, glow(107, 122, 202, '#ffec8c14', '#62210a06', '#40142b49')),
          ),
        )
      },
      320,
      340,
      0.74,
      folder,
    )
  }
}

// Chart under the pieces. The scattered broken strokes remain visible
// between islands and in the bays at the corners of a wide display.
painting(
  'sea',
  9091,
  () => {
    box(0, 0, 960, 760, linear(0, 0, 310, 790, '#0e6479', '#108389', '#0b7181', '#0d536b'))
    for (let i = 0; i < 75; i++) {
      const x = r(0, 960),
        y = r(0, 760),
        a = r(70, 210)
      oval(x, y, a, a, glow(x, y, a, pick('#0838613a', '#31e9c032', '#0835662c'), '#4093c600'))
    }
    for (let i = 0; i < 7600; i++) {
      const x = r(-26, 950),
        y = r(0, 760)
      oval(x, y, r(2, 27), r(0.3, 2.4), pick('#00144816', '#94ffe316', '#58dcb51c'), r(-0.16, 0.09))
    }
    for (let i = 0; i < 720; i++) {
      const x = r(-10, 950),
        y = r(0, 760)
      group(
        x,
        y,
        r(0.3, 1.3),
        () => {
          line('M-9 0Q1-2 14 0M-3 3H3', pick('#e4ffdf42', '#9ff8df45', '#1b496459'), r(0.7, 1.6))
        },
        r(-0.12, 0.05),
      )
    }
    box(0, 0, 960, 760, glow(485, 310, 655, '#89eac500', '#01557208', '#03294299'))
  },
  960,
  760,
  0.38,
  folder,
)
