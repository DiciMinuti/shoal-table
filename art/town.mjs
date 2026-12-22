import {
  box,
  clip,
  ctx,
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
import { valley, oak, cluster, verge } from './countryside.mjs'

const roofs = {
  tile: ['#d75c28', '#9d3e1a', '#69261a', '#cc5318', '#f18338', '#913019', '#f9ac50'],
  slate: ['#627389', '#314456', '#202c45', '#566879', '#b6cad2', '#223448', '#a6b0bd'],
  straw: ['#dca039', '#a57425', '#6f391c', '#dc8830', '#f4be5c', '#b96b20', '#ffdb83'],
}

function masonry(d, x, y, w, h, lit = true, stone = 11) {
  const wall = path(
    d,
    lit
      ? linear(x, y, x + w / 2, y + h, '#ffd991', '#f9e6b6', '#c9aa75')
      : wash(y, y + h, '#513222', '#8d6845', '#644935'),
    '#604628',
    1.8,
  )
  clip(wall, () => {
    for (let j = 0; j <= h / stone; j++) {
      const k = y + j * stone
      for (let i = 0; i < 1 + w / (stone * 1.9); i++) {
        const u = x + i * stone * 1.9 - (j % 2) * stone * 0.92
        const paint = pick(
          '#7b412126',
          '#ffefc743',
          '#eaba8463',
          '#9659264d',
          '#59291024',
          '#fcfded1c',
        )
        box(u + 1, k + 1, stone * 1.9 - 1, stone - 1, paint)
        if (rand() < 0.4) stroke(u, k, u + stone * 1.2, k, lit ? '#fff5bcb0' : '#b9895288', 1)
      }
    }
  })
}
export function ridge(d, shade, y, tall) {
  const [a, b, c, ...tones] = roofs[shade]
  const roof = path(d, wash(y, y + tall, a, b, c), '#47291c', 2)
  clip(roof, () => {
    for (let j = 0; j <= (tall + 110) / 5; j++) {
      for (let i = -21; i < 36; i++) {
        const u = i * 9 + (j % 2) * 4.5 - 2,
          v = y + j * 5 - u * 0.21
        stroke(
          u + 1,
          v + 2,
          u + 9,
          v + 1,
          pick(...tones) + pick('9e', 'b3', '99', 'bd'),
          rand(2, 5),
        )
        stroke(u + 2, v + 5, u + 9, v + 4, pick('#35161744', '#ffeb9555'), 1)
      }
    }
  })
}
export function windowArch(x, y, s, lit = true, door = false) {
  group(x, y, s, () => {
    const shape = 'M-10 0V-24Q-10 -31 0 -35Q10 -31 10 -24V0Z'
    path(shape, door ? '#321e18' : '#23252c', lit ? '#885135' : '#45291d', 2)
    if (door) {
      path('M-7 -1V-22Q-7 -28 -2 -29V-1Z', '#905227')
      stroke(-4, -24, -4, -1, '#482b20', 1)
      stroke(-8, -18, -2, -18, '#2d201a', 2)
      stroke(-8, -5, -2, -5, '#2d201a', 2)
      oval(-7, -12, 1, 1, '#d7ad59')
      line('M-13 0V-24Q-13 -33 0 -39Q13 -32 13 -24V0', lit ? '#a07650' : '#61432b', 2.5)
    } else {
      box(-6, -23, 5, 21, pick('#6b6864', '#9d9071', '#85a2a3', '#79665b', '#383735'))
      box(3, -23, 4, 21, pick('#41332a', '#564030', '#2b2626', '#ef9d4a'))
      line('M0 0V-30M-9 -23H9M-9 -12H9', lit ? '#ccad7b' : '#9d784d', 1.5)
      line('M-10 1H12', lit ? '#47301f' : '#34201b', 3)
      line('M-11 0H11', lit ? '#fbd699' : '#a47b4f', 1.5)
    }
    line('M-10 -4V-24Q-10 -31 0 -35', lit ? '#fff0c1' : '#b68954', 1.3)
  })
}

export function house(x, y, size, shade = 'tile', stone = false) {
  group(x, y, size, () => {
    path('M-58 -2L43 17L217 -22L134 -48Z', '#56341762')
    // Gabled front, side elevation, roof plane and chimney.
    masonry('M-56 -119L0 -211L57 -120V0H-56Z', -56, -212, 114, 213, true, stone ? 9 : 15)
    group(57, 0, 1, () => {
      ctx.transform(1, -0.21, 0, 1, 0, 0)
      masonry('M0 0V-130H109V0Z', 0, -130, 109, 130, false, stone ? 9 : 15)
      path('M0 -120H119V-95L0 -100Z', '#2e1b1869')
      for (let i = 0; i < 4; i++) {
        const u = 15 + i * 26
        windowArch(u, -66, 0.64, false)
        windowArch(u, -15, 0.64, false)
        if (!stone) stroke(u - 13, -104, u - 13, 1, '#462419', 4)
      }
      line('M0 -54H110M0 -59H108M0 -5H108', '#4a281b', 4)
    })
    ridge('M-2 -210L99 -235L176 -138L62 -114Z', shade, -242, 148)
    path('M81 -195V-245H105V-196L94 -184Z', '#ad6b43', '#703a26')
    path('M81 -245H92V-186L81 -195Z', '#f4c38b')
    box(78, -248, 29, 6, '#482918')
    for (let j = 0; j < 5; j++) stroke(81, -240 + j * 10, 90, -240 + j * 10, '#c47651', 1)
    line('M-5 -212L102 -236M57 -112L175 -137', '#3c2319', 5)
    line('M-5 -214L102 -238M57 -114L175 -139', roofs[shade][6], 2.7)
    if (!stone) {
      for (const u of [-54, -24, 24, 54]) stroke(u, -120, u, -4, '#592e1d', 4)
      for (const v of [-119, -58, -53, -6]) stroke(-56, v, 57, v, '#542c1c', 4)
      line(
        'M-52 -115L-22 -62L0 -109L21 -62L52 -116M-53 -52L-22 -6M22 -6L55 -53M-26 -119V-161M26 -119V-161M0 -207V-120M-50 -122L0 -159L52 -122',
        '#57301b',
        4,
      )
    }
    line('M-64 -112L0 -212L66 -112', '#48261a', 11)
    line('M-64 -116L0 -217L66 -116', '#cf6730', 5)
    line('M-64 -117L0 -219L66 -117', '#ffe08c', 2.4)
    line('M-56 -111L1 -201L56 -111V-102L4 -177L-56 -101Z', '#623b226b', 2)
    windowArch(0, -130, 0.8)
    for (const u of [-39, 0, 39]) windowArch(u, -67, 0.95)
    windowArch(-39, -17, 0.75)
    windowArch(39, -17, 0.75)
    windowArch(0, -1, 1.35, true, true)
    line('M-19 -1H18M-23 4H21', '#b39066', 4)
    line('M-19 -3H18M-23 3H21', '#f8dd99', 1.65)
    for (const u of [-39, 39]) {
      for (let j = 0; j < 17; j++)
        oval(
          u + wobble(10),
          -65 + wobble(3),
          rand(0.7, 3),
          rand(0.5, 2.4),
          pick('#535a27', '#747c25', '#c5361d', '#b23519', '#ee8d32'),
        )
    }
  })
}

export function passer(x, y, s, color = '#873729', lean = 0) {
  group(
    x,
    y,
    s,
    () => {
      oval(7, 0, 12, 2.1, '#50331f69', 0.1)
      stroke(-1, -9, -3, -1, '#33251e', 2.5)
      stroke(1, -10, 3, -2, '#241a1a', 2.4)
      path('M-4 -21Q0 -24 4 -21L7 -7L0 -8L-6 -6Z', color, '#442d22', 0.8)
      path('M-4 -20L-1 -21L-2 -11L-6 -7Z', '#ffde8770')
      stroke(-4, -17, -7, -12, '#462b23', 1.9)
      oval(0, -25, 3, 3.8, '#da9a64')
      oval(1, -27, 4, 2, pick('#492e1c', '#f5deb1', '#7f461e'))
      oval(0.4, -26, 5, 1.1, '#63402a')
    },
    lean,
  )
}

export function square() {
  valley(220)
  for (let i = 0; i < 21; i++) cluster(i * 24, 190 + wobble(26), rand(7, 24), 'far', 0)
  for (let j = -1; j < 7; j++)
    house(j * 72, rand(214, 247), rand(0.32, 0.68), pick('tile', 'straw', 'slate'))
  path('M-12 219L497 241V452H-6Z', wash(223, 444, '#947246', '#d8b27d', '#efd99e', '#ac875f'))
  for (let i = 0; i < 5200; i++) {
    const y = rand(217, 443),
      x = rand(0, 480),
      s = (y - 140) / 235
    stroke(
      x,
      y,
      x + rand(4, 16) * s,
      y + wobble(s),
      pick('#34181339', '#fff2c377', '#7e533134', '#e3c59269', '#cfaa727d'),
      rand(1, 5) * s,
    )
  }
  for (let i = 0; i < 11; i++)
    passer(
      rand(28, 462),
      rand(233, 276),
      rand(0.44, 0.8),
      pick('#a34316', '#734928', '#395168', '#e9c384'),
    )
}

export function foreground() {
  path('M-3 383L112 404L167 399L262 435L406 398L490 409V450H-3Z', '#48302263')
  for (let j = 0; j < 9; j++)
    cluster(rand(-28, 53), rand(321, 438), rand(7, 35), pick('light', 'oak'))
  for (let j = 0; j < 9; j++)
    cluster(rand(392, 500), rand(372, 467), rand(14, 32), pick('dark', 'oak'))
  verge(0, 443, 107, 24, true)
  verge(409, 443, 86, 33, true)
}

function hangingSign(x, y, book = false) {
  group(x, y, 1, () => {
    line(
      'M-3 -18V15M-3 -4Q15 -11 42 -6Q49 -7 46 -11Q42 -13 42 -9M0 5L19 -7M7 -6V7M36 -6V7',
      '#211e21',
      2.4,
    )
    path('M4 3H38V27L20 33L4 27Z', '#512e21', '#231918', 2)
    path('M6 4H36V26L21 30L6 26Z', book ? '#213745' : '#8c3119', '#f6ae45', 1.8)
    if (book) {
      path('M9 10Q15 7 21 11Q28 7 33 10V22Q27 20 21 24Q15 20 9 22Z', '#ffedb5')
      line('M21 11V23M11 13L18 14M11 16L18 17M24 13L31 12M24 16L31 15', '#a5793c', 1)
    } else {
      path('M20 6L23 14L32 14L25 19L28 25L20 21L13 25L16 19L10 14L18 14Z', '#fbd478')
    }
  })
}
export function library() {
  square()
  house(-6, 276, 0.96, 'straw')
  house(372, 282, 1, 'slate')
  oak(37, 278, 0.63, 'dark')
  house(201, 318, 1.22, 'tile', true)
  // A copper dormer and slate ridge peak above the reading room.
  group(317, 169, 0.76, () => {
    path('M-19 0V-38L0 -64L35 -71L58 -34L23 -25V-5Z', '#6c4732', '#4d2d1f')
    path('M-21 0V-38L0 -64L21 -32V5Z', '#ffe3aa')
    ridge('M-2 -63L35 -71L58 -34L23 -25Z', 'slate', -71, 62)
    windowArch(0, -6, 1.1)
    line('M-25 -35L-2 -68L26 -26', '#52301c', 5)
  })
  line('M125 232L272 232L415 204M125 240L272 240L415 212', '#673e24', 3.3)
  line('M125 233L272 233L415 205', '#eeca8d', 2.8)
  house(38, 338, 0.76, 'slate', true)
  hangingSign(276, 226, true)
  // Low stacks of books under the sign and stone steps leading to the door.
  for (let i = 0; i < 5; i++) {
    const y = 320 + i * 5
    stroke(170 - i * 5, y, 231 + i * 5, y, '#754f32', 5.7)
    stroke(170 - i * 5, y - 2, 231 + i * 5, y - 2, '#f8e0ad', 2.8)
  }
  group(265, 309, 1, () => {
    for (const x of [0, 47]) stroke(x, 1, x, 14, '#482b20', 5)
    stroke(-8, 0, 55, 0, '#614326', 6)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++) {
        const x = j * 19 + rand(-2, 1),
          y = -6 - i * 5
        box(x, y, 16, 5, pick('#792a12', '#234459', '#695339'))
        box(x + 3, y + 1, 13, 2.4, '#eedbaa')
      }
  })
  passer(166, 355, 1.62, '#623332')
  passer(193, 349, 1.34, '#3b5f6b')
  passer(288, 387, 1.9, '#28576a')
  passer(312, 381, 1.61, '#bf5721', 0.12)
  passer(362, 313, 0.93, '#713421')
  passer(384, 330, 1.26, '#575d31')
  oak(455, 359, 0.86, 'oak')
  foreground()
}

function roundWindow(x, y, r) {
  oval(x, y, r + 4, r + 4, '#58341d')
  oval(x, y, r + 2, r + 2, '#ffe7b0')
  oval(x, y, r, r, '#433630')
  for (let j = 0; j < 12; j++) {
    group(
      x,
      y,
      r / 22,
      () => {
        path('M0 -7Q-9 -21 0 -21Q9 -21 0 -7Z', j % 3 === 0 ? '#ab4226' : '#254a61', '#dba85e', 1)
        oval(0, -17, 1.5, 2.4, '#ffec92')
      },
      (TAU * j) / 12,
    )
  }
  oval(x, y, r * 0.32, r * 0.32, '#dca95e')
  oval(x, y, r * 0.21, r * 0.21, '#862717')
}
function spire(x, y, s, church = false) {
  group(x, y, s, () => {
    masonry('M-34 0L-34 -179L22 -178V4Z', -34, -182, 60, 192)
    masonry('M22 4V-178L61 -189V-9Z', 22, -190, 40, 204, false)
    for (const z of [-29, -88, -99, -156, -175, 0]) {
      stroke(-38, z, 22, z, '#422a1c', 5)
      stroke(22, z, 64, z - 11, '#3b281c', 5)
      stroke(-38, z - 1, 22, z - 1, '#e4b47d', 3)
      stroke(22, z - 1, 64, z - 12, '#8e684d', 3)
    }
    windowArch(-18, -110, 0.88)
    windowArch(6, -110, 0.88)
    windowArch(39, -117, 0.85, false)
    windowArch(52, -120, 0.75, false)
    windowArch(35, -48, 0.7, false)
    windowArch(-6, -45, 0.83)
    ridge('M-43 -172L7 -274L71 -188L23 -170Z', church ? 'slate' : 'tile', -278, 140)
    path('M7 -274L23 -170L71 -188Z', '#261c1e70')
    line('M-42 -172L7 -277L23 -172', '#ffdfa0', 2)
    line('M-45 -171L24 -168L73 -186', '#39281d', 4)
    stroke(7, -270, 7, -302, '#48271b', 2.5)
    if (church) stroke(-2, -293, 16, -293, '#48271b', 3)
    else path('M7 -300Q32 -309 54 -296Q30 -299 52 -283Q31 -295 7 -284Z', '#b43319')
    oval(7, -277, 4, 4, '#c38f30')
    oval(6, -279, 2, 2, '#fff5b0')
  })
}
export function church() {
  square()
  oak(440, 258, 1.18, 'dark')
  house(258, 315, 1.12, 'slate', true)
  spire(131, 331, 1.04, true)
  masonry('M190 329L190 194L255 119L322 201V329Z', 190, 119, 150, 224)
  ridge('M254 111L365 84L464 185L328 200Z', 'slate', 70, 173)
  line('M179 200L255 112L334 202', '#392318', 9)
  line('M179 196L255 108L334 198', '#ffdfae', 3)
  roundWindow(254, 201, 23)
  windowArch(254, 326, 2.27, true, true)
  for (const x of [198, 306]) {
    windowArch(x + 4, 299, 0.9)
    path('M' + x + ' 225l-6 28v73h16v-70Z', '#b48e67', '#6a503f', 2)
    stroke(x - 7, 313, x - 2, 247, '#ffe19f', 5)
  }
  for (let i = 0; i < 5; i++) {
    stroke(222 - i * 6, 331 + i * 5, 288 + i * 5, 331 + i * 5, '#866448', 5)
    stroke(222 - i * 6, 329 + i * 5, 288 + i * 5, 329 + i * 5, '#ecdb9a', 2)
  }
  oak(18, 357, 0.75, 'oak')
  for (let i = 0; i < 4; i++) cluster(372 + i * 32, 325 + wobble(13), 26, 'oak')
  passer(213, 367, 1.58, '#9f3d16')
  passer(239, 366, 1.55, '#252938')
  passer(265, 378, 1, '#b7792a')
  passer(331, 389, 1.84, '#744222')
  foreground()
}

export function hall() {
  square()
  house(-7, 288, 1.1, 'straw')
  house(429, 281, 0.88, 'tile')
  oak(84, 281, 0.67)
  spire(331, 292, 0.92)
  // Broad half-timbered facade and projecting entry porch.
  group(211, 342, 1.22, () => {
    masonry('M-93 0V-128H94V0Z', -93, -128, 188, 128, true, 9)
    masonry('M94 0L135 -16V-135L94 -128Z', 94, -140, 44, 138, false, 8)
    for (const z of [-112, -63, -57, -4]) {
      stroke(-93, z, 94, z, '#5b2c19', 4)
      stroke(94, z, 135, z - 14, '#482514', 4)
    }
    for (const x of [-77, -39, 0, 39, 77]) {
      windowArch(x, -71, 0.98)
      windowArch(x, -12, 0.94)
      path(
        'M' + (x - 12) + ' -66v26l12 6l12 -6v-26Z',
        x === 0 ? '#b82e16' : '#284856',
        '#d39c4f',
        1.8,
      )
      stroke(x, -61, x, -41, '#f3c250', 1.7)
      stroke(x - 7, -53, x + 7, -53, '#f3c250', 1.8)
    }
    for (const x of [-93, -58, -17, 17, 58, 93]) stroke(x, 0, x, -116, '#552a19', 5)
    ridge('M-104 -115L-63 -185L123 -192L144 -131L95 -113Z', 'tile', -215, 155)
    line('M-104 -115L-63 -185L123 -192L144 -131L95 -113L-104 -115', '#542817', 3)
    line('M-103 -117L-65 -187L123 -194', '#efb664', 3.3)
    for (const x of [-80, 79])
      group(x, -125, 0.53, () => {
        path('M-16 0V-24L0 -47L16 -24V0Z', '#f1c281', '#51271a')
        line('M-19 -22L0 -48L20 -21', '#51271a', 4)
        windowArch(0, -5, 0.56)
      })
    path('M-36 -115V-154L0 -216L34 -154V-115Z', '#ffd68d', '#53311b', 4)
    line('M-44 -148L0 -220L44 -149M-37 -115H35M-33 -153H34', '#3c261b', 5)
    line('M-45 -152L0 -222L45 -151', '#e6944e', 3)
    oval(0, -152, 26, 26, '#302429')
    oval(0, -152, 23, 23, '#e7ab51')
    oval(0, -152, 21, 21, '#223541')
    for (let n = 0; n < 12; n++)
      group(0, -152, 1, () => stroke(0, -16, 0, -20, '#ffec9e', 1.7), (n * TAU) / 12)
    line('M-9 -158L0 -152L12 -167', '#ffde79', 2)
    oval(0, -152, 2, 2, '#ffdf80')
    path('M-24 0V-50L0 -74L25 -50V0Z', '#dbb77e', '#8d6949')
    line('M-28 -44L0 -76L29 -44', '#472b1e', 6)
    windowArch(0, 0, 1.45, true, true)
    for (let i = 0; i < 5; i++) {
      stroke(-28 - i * 5, i * 6, 28 + i * 5, i * 6, '#765438', 6)
      stroke(-28 - i * 5, i * 6 - 1, 28 + i * 5, i * 6 - 1, '#e5c694', 3)
    }
  })
  for (let i = 0; i < 14; i++) {
    const x = rand(47, 403)
    passer(
      x,
      rand(345, 408),
      rand(0.8, 1.45),
      pick('#47291c', '#55653c', '#af3d15', '#244c61', '#c79033'),
    )
  }
  oak(477, 351, 0.65)
  foreground()
}

export function university() {
  square()
  // Scholastic courtyard with a stone arcade and two wings around the cloister.
  house(213, 266, 0.87, 'tile', true)
  spire(125, 261, 0.72, true)
  spire(354, 262, 0.79)
  for (let i = 0; i < 7; i++) {
    const x = 91 + i * 46
    group(x, 308, 1, () => {
      box(-23, -105, 47, 105, '#d7a866')
      windowArch(0, -61, 1)
      path(
        'M-20 1V-27Q-20 -44 0 -49Q20 -43 20 -27V1Z',
        wash(-48, -2, '#1d1b1b', '#493128', '#65432c'),
        '#f7cd96',
        3,
      )
      line('M-23 -54H23M-24 -106H24', '#946339', 4)
      line('M-23 -10V-38M-26 -34H-20M-26 -7H-20', '#fff3b6', 4)
    })
  }
  ridge('M67 202L90 158H373L392 202Z', 'slate', 149, 83)
  line('M65 202H391M91 159H374', '#683c26', 4)
  house(379, 340, 1.15, 'slate', true)
  house(-57, 337, 0.97, 'tile', true)
  oak(116, 327, 0.43)
  for (const x of [154, 186, 321, 304, 230]) passer(x, rand(318, 342), rand(1, 1.25), '#2c282c')
  // Two-tier fountain and small travelling scholars.
  oval(228, 371, 58, 20, '#725641')
  oval(228, 365, 58, 19, '#e5cfa5')
  oval(228, 365, 51, 13, '#537273')
  oval(221, 362, 41, 9, '#94bfac')
  path('M213 365Q227 341 218 326H238Q228 347 242 365Z', '#987047', '#745537', 2)
  line('M216 365Q227 351 222 324', '#fff1b1', 4)
  oval(228, 325, 27, 9, '#8e653e')
  oval(228, 322, 27, 7, '#dbc59f')
  oval(228, 322, 23, 5, '#77a197')
  stroke(228, 320, 228, 306, '#94754d', 6)
  oval(228, 306, 6, 6, '#d7b86f')
  for (let j = 0; j < 20; j++) {
    const x = rand(-23, 23)
    stroke(228 + x, 324, 228 + 1.6 * x, rand(359, 369), '#d0fff180', rand(0.25, 1.1))
    oval(228 + 1.6 * x, 366 + wobble(4), rand(2, 7), 1, '#dbedcd77')
  }
  passer(109, 394, 2.1, '#31222a')
  passer(145, 398, 1.9, '#533324')
  passer(342, 390, 1.6, '#2c3a47')
  oak(455, 359, 0.74)
  foreground()
}
export function barrel(x, y, s) {
  group(x, y, s, () => {
    oval(6, 0, 26, 5, '#5a3d296c')
    path(
      'M-15 -39Q-20 -21 -15 -3Q0 3 15 -3Q20 -19 15 -39Z',
      linear(-19, -20, 17, -20, '#754521', '#d29749', '#8d4e21', '#3b281c'),
      '#422b1f',
      1,
    )
    for (let j = -12; j <= 12; j += 5) {
      line('M' + j + ' -38Q' + 1.5 * j + ' -19 ' + j + ' -3', '#4227179e', 1)
    }
    for (const z of [-34, -26, -12, -6]) {
      line('M-16 ' + z + 'q16 7 32 0', '#201e22', 3)
      line('M-16 ' + (z - 1) + 'q16 7 32 0', '#a2a19a', 0.9)
    }
    oval(0, -39, 15.8, 4.7, '#412514')
    oval(0, -38, 14, 3.8, '#cc934d')
  })
}
export function stall(x, y, s, red = true) {
  group(x, y, s, () => {
    const bright = red ? '#b92e15' : '#25586b'
    const dark = red ? '#681808' : '#143541'
    path('M0 0L128 -4L130 -129L0 -129Z', wash(-112, 0, '#1e1b14', '#64361d'))
    for (const x of [0, 20, 109, 129]) stroke(x, 0, x, -132, '#512919', 5)
    passer(66, -28, 2.3, '#977449')
    for (let j = 0; j < 7; j++) {
      group(j * 20 - 8, -93, 1, () => {
        path('M0 0L12 -46H31L20 0Z', j % 2 ? bright : '#ffecb3', '#844928', 0.45)
        path('M0 0H20V11Q10 22 0 11Z', j % 2 ? dark : '#d0b38b', '#573e29', 0.55)
        stroke(0, 1, 20, 1, '#ffe0a2', 1.4)
        stroke(4, -4, 11, -37, '#fff8cd60', 2)
      })
    }
    stroke(0, -138, 140, -138, '#492114', 3)
    box(-4, -29, 137, 28, '#673718')
    for (let j = 0; j < 11; j++) box(j * 12 - 3, -25, 11, 23, pick('#bc7534', '#854423', '#8d5427'))
    line('M-3 -28H133M-3 -6H134', '#482618', 4)
    line('M-3 -30H133M-3 -8H134', '#ffce7e', 1.5)
    const fruits = [
      ['#b33611', '#eb5610'],
      ['#748119', '#acaf26'],
      ['#ffa620', '#e26b1c'],
    ]
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < 36; j++) {
        const u = 22 + 43 * k + wobble(15),
          v = -31 - rand(0, 15) + Math.abs(u - 22 - 43 * k) / 2
        oval(u, v, 4.8, 5.3, pick(...fruits[k]))
        oval(u - 1, v - 1.6, 2, 1.5, '#fff690af')
      }
    }
  })
}

export function market() {
  square()
  oak(60, 251, 0.9)
  house(148, 274, 1.02, 'tile')
  house(382, 270, 1.07, 'straw')
  stall(287, 300, 0.87, false)
  stall(7, 354, 1.48)
  passer(143, 378, 2.86, '#255366')
  passer(195, 381, 2.4, '#81442b')
  passer(231, 340, 1.98, '#aa4318')
  passer(269, 339, 1.9, '#db9e46')
  passer(272, 380, 1.44, '#e3bf7b')
  stall(338, 384, 1.34)
  for (const [x, y, s] of [
    [37, 391, 1.4],
    [81, 379, 1.1],
    [317, 409, 1.35],
    [362, 417, 0.98],
  ])
    barrel(x, y, s)
  foreground()
}
