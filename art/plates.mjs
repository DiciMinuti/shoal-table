import { clip, group, line, painting, path, pick, rand, stroke, wash, wobble } from './paint.mjs'
import { valley, oak, cluster, verge, stakes, track } from './countryside.mjs'

import { knight } from './knight.mjs'
import './stock.mjs'
import { library, church, hall, university, market } from './town.mjs'
import { plenty, monopoly } from './trade.mjs'

function roadside() {
  valley(184)
  for (let i = 0; i < 34; i++) cluster(i * 16, rand(185, 205), rand(5, 15), 'far', 0)
  oak(392, 212, 0.23, 'far')
  path(
    'M-3 238Q149 225 245 244Q341 259 490 207V449H-2Z',
    wash(240, 446, '#adb141', '#868524', '#bec13b', '#65721f'),
  )
  for (let i = 0; i < 1100; i++) {
    const x = rand(0, 480),
      y = rand(249, 441)
    stroke(
      x,
      y,
      x + rand(-14, 12),
      y + wobble(1.7),
      pick('#dee05c80', '#606b2148', '#4b521c69', '#e6ce6288'),
      rand(0.2, 2),
    )
  }
  const road = track(
    'M67 454C129 353 398 320 337 277C309 255 185 260 219 228Q243 211 353 207Q245 218 235 231C219 249 335 237 386 266C467 317 314 391 289 458Z',
    202,
    263,
    271,
    437,
  )
  clip(road, () => {
    for (let i = 0; i < 16; i++) {
      group(wobble(7), wobble(4), 1, () => {
        line(
          'M113 452C160 361 426 315 350 272C311 248 163 257 238 224',
          pick('#9766294b', '#ffea9655'),
          rand(1, 5),
        )
        line(
          'M239 456C280 388 441 323 380 280C322 246 189 257 228 222',
          pick('#864d294b', '#ffe98d3b'),
          rand(1, 6),
        )
      })
    }
  })
  path('M480 331L375 300L341 299L394 318L304 306Q263 320 285 331L411 355L480 364Z', '#3e491c91')
  path('M0 308Q54 328 161 296L218 300L120 282L87 279L138 269Q28 248 0 249Z', '#45482199')
  oak(93, 271, 1.08)
  oak(-6, 282, 0.69, 'dark')
  oak(479, 317, 0.92, 'dark')
  stakes(25, 338, 1.1, 3)
  stakes(151, 333, 0.71, 3)
  for (let i = 0; i < 30; i++) {
    const x = rand(-15, 144),
      y = 443 - x * 0.54
    for (let n = 0; n < 3; n++) verge(x, y + n * 10, 17, rand(9, 30), true)
  }
  for (let x = 307; x < 500; x += 12) verge(x, 451 - (x - 300) * 0.51, 30, rand(12, 31), true)
  for (let j = 0; j < 20; j++)
    cluster(rand(365, 507), rand(368, 440), rand(13, 57), pick('oak', 'dark', 'light'))
  verge(331, 439, 151, 35, true)
  cluster(24, 417, 56)
  verge(0, 441, 98, 36, true)
}

painting('roads', 5688, roadside)
painting('knight', 10298, knight)
painting('library', 86372, library)
painting('church', 345498, church)
painting('hall', 7575, hall)
painting('university', 84, university)
painting('market', 963, market)
painting('plenty', 1647, plenty)
painting('monopoly', 5754, monopoly)
