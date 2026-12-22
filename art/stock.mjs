import {
  box,
  glow,
  group,
  line,
  linear,
  oval,
  painting,
  path,
  pick,
  rand,
  stroke,
  TAU,
  wash,
} from './paint.mjs'

// A single piece of linen shared by all faces. All titles and rules are live text.
export function stock() {
  box(0, 0, 560, 870, linear(0, 0, 465, 870, '#ffe7ab', '#f5d795', '#efd090', '#f6d893'))
  box(0, 0, 560, 870, glow(343, 662, 319, '#f5e6bf', '#e7d6b7', '#e8d7af00'))
  box(
    11,
    37,
    538,
    770,
    linear(0, 0, 560, 0, '#e6d6be00', '#efe2c4', '#ebdcbd', '#efe1be', '#e6d5bd00'),
  )
  // Old paper folds, the edge of a second sheet and subtle hairline fibres.
  for (let i = 0; i < 7200; i++) {
    const x = rand(0, 560),
      y = rand(0, 870)
    stroke(
      x,
      y,
      x + rand(-9, 9),
      y + rand(-21, 21),
      pick('#77421d12', '#ffeeb438', '#fff7db56'),
      rand(0.25, 1.3),
    )
  }
  for (let i = 0; i < 50; i++) {
    const x = rand(10, 550),
      y = rand(120, 870)
    oval(x, y, rand(6, 87), rand(1, 11), pick('#95663107', '#fff3ed1a', '#fffdde26'), rand(-1, 1))
  }
  for (const s of [-1, 1]) {
    group(
      280,
      502,
      s,
      () => {
        line(
          'M0 17Q87 44 175 2Q224 -15 249 65Q211 44 198 -3Q234 1 257 32M-9 13Q106 64 193 -5Q232 -25 256 73L213 45L249 3',
          '#ba90547a',
          1.7,
        )
        line('M207 -6Q193 18 257 65Q234 17 200 26M173 -6Q237 44 255 -7L254 -105', '#fff7dd9c', 3)
        path(
          'M201 -14Q213 19 260 16Q243 28 222 1Q266 31 252 -22Q237 25 201 -14ZM193 4L208 24L200 21Z',
          '#9a7f5961',
        )
        line(
          'M0 266Q67 239 138 297Q190 331 256 328M0 260Q90 253 111 290Q195 265 238 300L254 321M148 268Q205 342 246 288Q236 353 143 308Q63 283 50 306M249 1Q261 39 252 96L251 216Q243 257 263 290',
          '#bd915934',
          2,
        )
        line(
          'M3 282Q76 245 156 294Q210 355 260 294Q226 293 195 324M200 351Q258 292 249 225L248 58M156 328Q183 291 248 329',
          '#fff5d990',
          3,
        )
      },
      0,
      1,
    )
  }
  line(
    'M15 90V35Q15 13 34 14H531Q547 13 546 31V796M68 861H517Q554 862 553 830V107',
    '#fff5c96b',
    2.4,
  )
  line('M39 511V34H520V519', '#85532e78', 6)
  line('M35 502V33H521V513', '#fff8d8dd', 2.7)
  line('M41 479V37H515V502', '#674421b0', 3)
  // Small treeline in the lower right, echoing the landscape on the menu.
  group(465, 835, 1, () => {
    for (const [x, h] of [
      [0, 25],
      [18, 30],
      [37, 25],
    ]) {
      group(x, -h, h / 30, () => {
        path(
          'M0 0L-5 12L-3 11L-8 21L-5 19L-10 27L-1 26V30H2V26L9 27L5 19L8 21L3 11L5 13Z',
          '#4b3929',
        )
        path('M0 0L-6 13L-3 11L-8 21L-5 19L-10 27L-4 23Z', '#aa864a')
      })
    }
  })
}
export function medal() {
  box(0, 0, 96, 96, linear(0, 0, 82, 90, '#fff7dd', '#daa754', '#523a24', '#ba924a'))
  oval(48, 48, 44, 44, '#70451f')
  oval(48, 48, 43, 43, wash(5, 91, '#862218', '#cb3b22', '#ed8130', '#ffde64', '#e59826'))
  for (let j = 0; j < 20; j++) {
    group(48, 54, 1, () => path('M-3 -18L0 -39L4 -17Z', '#ffde5860'), (j * TAU) / 20)
  }
  oval(48, 48, 25, 25, '#fff490')
  path('M6 48Q40 44 64 56Q72 54 89 47L85 66L61 80L33 79L12 68Z', '#d58d22')
  path('M9 55Q36 69 67 58L87 52L80 70L57 85L32 83L14 71Z', '#885328')
  path('M13 68Q60 57 80 74Q41 103 13 68', '#f5c449')
  line('M4 50A44 44 0 0 1 84 23', '#f9da7f', 2)
}
painting('paper', 1115, stock, 560, 870, 0.88)
painting('medal', 589, medal, 96, 96, 0.55)
