import {
  box,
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
import { valley, oak, cluster, stakes } from './countryside.mjs'
import { house, barrel, windowArch, ridge, passer } from './town.mjs'

function mill(x, y, size) {
  group(x, y, size, () => {
    path(
      'M-54 1L-34 -135H37L57 0Q12 17 -54 1Z',
      linear(-45, 0, 50, 0, '#e1c282', '#fff4cc', '#d4b37b', '#674935'),
      '#704a2a',
      2,
    )
    for (let i = 0; i < 185; i++) {
      const y = rand(-128, 0),
        x = rand(-40 - y * 0.095, 42 + y * 0.086)
      box(x, y, rand(4, 11), rand(2, 5), pick('#77402a34', '#fff7cc59', '#a460374d'))
    }
    windowArch(-18, 1, 1.08, true, true)
    windowArch(18, -29, 0.53, false)
    windowArch(-4, -69, 0.63)
    line('M-44 -52Q0 -38 49 -52M-44 -70Q0 -55 49 -70', '#523222', 3.4)
    for (let i = -4; i <= 4; i++)
      stroke(i * 11, -64 - i * i * 0.42, i * 11, -46 - i * i * 0.43, '#5e3a23', 2.4)
    ridge(
      'M-49 -131Q-41 -160 -12 -174L0 -189L14 -174Q45 -153 47 -130Q8 -114 -49 -131Z',
      'tile',
      -194,
      100,
    )
    line('M-49 -131Q0 -116 47 -130', '#402317', 5)
    for (let i = 0; i < 4; i++) {
      group(
        -8,
        -127,
        1,
        () => {
          path(
            'M-3 -34L-4 -126H19L21 -39Z',
            linear(-3, -107, 19, -43, '#d7ad6a', '#fff2c6', '#ffe19d'),
            '#492e1e',
            2.1,
          )
          stroke(0, -6, 0, -128, '#462c1c', 5)
          stroke(-2, -5, -2, -128, '#ca8951', 1.45)
          stroke(10, -126, 11, -39, '#754a2a', 1)
          for (let i = 0; i < 11; i++)
            stroke(-4, -125 + i * 8.6, 20, -125 + i * 8.6, '#825934', 1.24)
        },
        (TAU * i) / 4 + 0.63,
      )
    }
    oval(-8, -127, 10, 10, '#462719')
    oval(-10, -130, 6, 6, '#976032')
    oval(-11, -131, 3, 3, '#ebc177')
  })
}

function sheaf(x, y, s) {
  group(x, y, s, () => {
    oval(12, 2, 70, 10, '#6a391e7b')
    path(
      'M-49 0L-13 -69L-40 -114L5 -132L39 -114L15 -70L49 0Q-3 15 -49 0Z',
      linear(-45, 0, 40, 0, '#bc6719', '#db9331', '#c1791b', '#6c3318'),
    )
    for (let i = 0; i < 174; i++) {
      const x = rand(-1, 1)
      const z = rand(-4, 9),
        u = x * 48 + wobble(8),
        v = x * 14
      const c =
        x < 0.12
          ? pick('#fbbc38', '#ffdf77', '#b66a21', '#dbc56d', '#ef9824')
          : pick('#95581c', '#a4571d', '#6d340d', '#e29b23')
      stroke(u, z, v, -66, c, rand(0.4, 2.7))
      const t = -119 + wobble(22)
      stroke(v, -66, x * 34, t, c, 1.5)
      oval(x * 34, t, 1.8, rand(3.2, 9), c, -x * 0.45)
    }
    for (let i = 0; i < 5; i++)
      line('M-17 ' + (-65 + i * 2) + 'q18 5 35 -1', pick('#764527', '#b26f27', '#54311c'), 1.8)
    path('M-6 -62L12 -56L22 -66L3 -61L35 -36L10 -59L-4 -40Z', '#80401a')
  })
}
export function plenty() {
  valley(179)
  for (let i = 0; i < 30; i++) cluster(rand(3, 483), rand(191, 224), rand(6, 23), 'far', 0)
  house(48, 243, 0.46, 'straw')
  house(127, 240, 0.42)
  oak(190, 221, 0.34)
  oak(432, 242, 0.5)
  mill(298, 261, 0.98)
  path(
    'M-3 255Q115 207 290 266Q408 281 487 234V446H-2Z',
    wash(240, 450, '#f4b827', '#e29214', '#f4ac15', '#a05418'),
  )
  for (let i = 0; i < 9600; i++) {
    const x = rand(0, 480),
      y = rand(250, 451),
      r = (y - 175) / 280
    if (y < 253 + 13 * Math.sin((x - 210) / 128)) continue
    const wind = rand(-4, 6) + Math.cos(x / 37) * 7
    stroke(
      x,
      y,
      x + wind * r,
      y - r * rand(5, 25),
      pick('#fff193b5', '#ffd55c', '#df8529', '#f4bc39', '#c68320', '#68351678'),
      rand(0.4, 2.6),
    )
  }
  stakes(-17, 300, 0.9, 5)
  sheaf(87, 372, 0.83)
  sheaf(169, 353, 0.62)
  sheaf(379, 331, 0.59)
  sheaf(289, 408, 1.22)
  // Tall stems at the front cut across the sunlit field.
  for (let i = 0; i < 171; i++) {
    const x = rand(-10, 502)
    const h = rand(28, 74) + Math.abs(228 - x) * 0.16
    const c = pick('#ac6a22', '#824e1b', '#faaf19', '#ffd755', '#f7a628', '#f8ca4b')
    const dx = rand(-38, 24)
    stroke(x, 447, x + dx, 451 - h, c, 1.7)
    for (let j = 0; j < 7; j++) {
      const u = x + dx + dx * j * 0.027,
        v = 450 - h - j * 3
      oval(u + (j % 2 ? 1 : -1) * 1.8, v, 1.84, 4.87, c, j % 2 ? 0.55 : -0.44)
      stroke(u, v, u + dx * 0.16, v - 10, '#ffec867a', 0.7)
    }
  }
}

function ship(x, y, s) {
  group(x, y, s, () => {
    const rig = '#462618'
    // Mast and shrouds.
    stroke(-8, -3, -9, -189, rig, 5)
    stroke(-6, -173, 93, -25, rig, 1.6)
    stroke(-9, -171, -98, -29, rig, 1.4)
    stroke(-12, -173, -71, -25, rig, 1)
    stroke(26, -29, -10, -166, rig, 1.3)
    stroke(20, -19, 101, -43, rig, 3.8)
    path('M-11 -186Q-41 -198 -67 -183Q-42 -178 -61 -169Q-35 -182 -10 -165Z', '#ad2417')
    // Square sail, seams and a red trailing edge.
    path(
      'M-71 -140Q-22 -157 47 -133Q34 -74 61 -53Q-5 -73 -63 -51Q-91 -105 -71 -140Z',
      linear(-56, -146, 30, -37, '#fcebbb', '#fff6d8', '#dfbd86', '#ebdbb3', '#ae8150'),
      '#81542c',
      1,
    )
    path('M-72 -140Q-91 -105 -63 -51L-52 -54Q-78 -114 -62 -142Z', '#ae2d15')
    path('M45 -134Q31 -75 60 -54L50 -56Q26 -78 32 -138Z', '#a02a14')
    for (let j = 0; j < 7; j++) line('M' + (-58 + 13 * j) + ' -142q-13 48 9 81', '#bd894783', 1.35)
    line('M-81 -138Q-16 -157 55 -132', rig, 5)
    path('M-33 -81L-15 -113L4 -83L-15 -91Z', '#b43619')
    path('M-24 -84H-6L-16 -73Z', '#c74d20')
    for (let j = 0; j < 4; j++) stroke(-20 + j * 7, -58, -31 + j * 16, -21, rig, 1)
    // Clinker planks and raised stern.
    path(
      'M-96 -43L-53 -35L-45 -25Q16 -18 88 -36L62 -5Q4 10 -68 -5Z',
      wash(-40, 0, '#b96420', '#5e2a18', '#381f1a'),
      rig,
      2.4,
    )
    line('M-88 -34L-53 -26L-47 -20Q12 -14 80 -30M-73 -14Q1 1 71 -19', '#d98c42', 2)
    line('M-94 -47L-56 -38L-49 -26Q5 -16 84 -36', '#e9b964', 3)
    for (let i = -3; i <= 3; i++) oval(i * 16, -14 - i * i * 0.49, 3, 3, '#261617')
    for (let j = 0; j < 45; j++) {
      const x = rand(-88, 78),
        y = rand(1, 63)
      stroke(x, y, x + rand(2, 28), y, pick('#5e352667', '#ffcd8669', '#3a2f287d'), rand(1, 5))
    }
  })
}

export function monopoly() {
  valley(253)
  box(0, 215, 480, 225, wash(215, 422, '#82a591', '#287884', '#32565c', '#19394c'))
  for (let j = 0; j < 1900; j++) {
    const x = rand(0, 480),
      y = rand(217, 411)
    stroke(
      x,
      y,
      x + rand(2, 28),
      y + wobble(1.6),
      pick('#fff8c782', '#73c3b381', '#04507466', '#2d554a57'),
      rand(0.3, 2.5),
    )
  }
  for (let x = 0; x < 96; x += 15) house(x, rand(220, 230), rand(0.12, 0.22))
  ship(70, 254, 0.43)
  ship(385, 245, 0.25)
  ship(226, 247, 1.18)
  // Timber pier with mooring posts.
  path('M-3 344L481 306V442H-2Z', wash(306, 440, '#a07040', '#e5b16b', '#583428'))
  for (let j = 0; j < 8; j++) {
    const y = 344 + j * 20
    stroke(0, y, 480, y - 39, '#4c2417', 3.5)
    stroke(0, y + 2, 480, y - 36, '#e4b770', 2.7)
    for (let i = 0; i < 58; i++) {
      const u = rand(-24, 480),
        v = y - u * 0.081 + rand(4, 19)
      stroke(
        u,
        v,
        u + rand(7, 84),
        v - 4,
        pick('#ffe59d56', '#7c4c2659', '#4f2c1e39'),
        rand(0.5, 2.3),
      )
    }
  }
  for (const [x, y] of [
    [85, 358],
    [364, 328],
    [28, 401],
  ]) {
    box(x - 11, y - 64, 22, 64, linear(x - 11, y, x + 11, y, '#43291d', '#b07539', '#351d15'))
    oval(x, y - 65, 11, 4, '#e5bf74')
    for (let i = 0; i < 6; i++)
      line(
        'M' + (x - 12) + ' ' + (y - 55 + i * 3) + 'q15 5 25 0',
        pick('#e5b45c', '#90582f', '#e3c682'),
        2.5,
      )
  }
  line('M-20 312Q38 327 85 310Q225 369 362 281Q455 318 503 229', '#4f301d', 4)
  line('M-20 311Q38 326 85 309Q225 368 362 280Q455 317 503 228', '#dab468', 2)
  passer(248, 359, 2.77, '#a53516')
  passer(288, 361, 3.06, '#214354', 0.06)
  for (const [x, y, s] of [
    [29, 354, 2.3],
    [402, 370, 2.4],
    [466, 351, 1.8],
    [87, 399, 2],
    [365, 421, 2.8],
    [431, 406, 2.4],
    [16, 428, 2.3],
    [145, 424, 1.49],
  ])
    barrel(x, y, s)
}
