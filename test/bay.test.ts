import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actions,
  advance,
  bundle,
  goal,
  lastRound,
  orders,
  price,
  round,
  roundLimit,
  same,
  seat,
  startBay,
  tally,
  total,
  winners,
  type Action,
  type Bay,
} from '../src/bay/engine'
import { decide } from '../src/bay/bot'
import { adjacent, goods, homes, sites, towns } from '../src/bay/map'
import { encode, restore } from '../src/bay/save'

function has(g: Bay, a: Action) {
  return actions(g).some((candidate) => same(candidate, a))
}
function doMoves(g: Bay, ...moves: Action[]) {
  return moves.reduce(advance, g)
}

test('The bay has reachable markets, three distinct opening cargoes per captain and no repeated neighbours', () => {
  for (let seed = 0; seed < 128; seed++) {
    const g = startBay(seed)
    assert.equal(g.board.length, 24)
    assert.deepEqual(
      g.board.flatMap((h, i) => (h.kind === 'town' ? [i] : [])),
      towns,
    )
    assert.equal(new Set(g.board.map((h) => h.kind)).size, goods.length + 1)
    for (const [i, tile] of g.board.entries()) {
      for (const j of adjacent[i]) {
        assert.notEqual(tile.kind, g.board[j].kind)
        assert.notEqual(tile.pip, g.board[j].pip)
        assert.ok(adjacent[j].includes(i))
      }
      assert.ok(tile.kind === 'town' ? tile.pip === 0 : tile.pip >= 1 && tile.pip <= 6)
    }
    for (const [i, start] of homes.entries()) {
      assert.equal(g.crews[i].ship, start)
      assert.equal(g.board[start].owner, i)
      assert.equal(tally(g, i).points, 1)
      assert.equal(new Set(adjacent[start].map((j) => g.board[j].kind)).size, 3)
      assert.equal(
        towns.filter((t) => adjacent[start].some((j) => adjacent[j].includes(t))).length,
        1,
      )
    }
  }
})
test('Double production pays both dice to every eligible port and beacon, except in the storm', () => {
  const g = startBay(214638561)
  homes.forEach((start, i) => {
    g.board[start].pip = i === 3 ? 4 : 2
  })
  g.board[homes[1]].level = 2
  g.weather = homes[2]
  const saved = structuredClone(g)
  const after = advance(g, ['roll'])
  assert.deepEqual(g, saved)
  assert.deepEqual(after.dice, [2, 2])
  assert.deepEqual(
    after.log.at(-1)?.gain.map((row) => row.length),
    [2, 4, 0, 0],
  )
  assert.deepEqual(
    after.crews.map((p) => total(p.cargo)),
    [7, 9, 5, 5],
  )
  assert.throws(() => advance(after, ['roll']))
})
test('Seven requires a new storm target. Salvage goes only to the active ship and the blocked island yields nothing', () => {
  const g = startBay(1)
  g.weather = 0
  const rolled = advance(g, ['roll'])
  assert.equal(rolled.phase, 'storm')
  assert.equal(actions(rolled).length, 21)
  assert.ok(actions(rolled).every((a) => a[0] === 'storm'))
  for (const rejected of [
    ['storm', 0],
    ['storm', 10],
    ['buy'],
    ['end'],
    ['play', 'wind'],
  ] as Action[])
    assert.throws(() => advance(rolled, rejected))
  const salvaged = advance(rolled, ['storm', 15])
  assert.equal(salvaged.weather, 15)
  assert.equal(total(salvaged.crews[0].cargo), 6)
  const sailed = advance(salvaged, ['sail', 15])
  assert.equal(total(sailed.crews[0].cargo), 6)
  assert.equal(sailed.phase, 'act')
  assert.throws(() => advance(sailed, ['sail', 16]))
})
test('One project is paid each turn. No construction over a rival, at a market or without cargo', () => {
  const g = advance(startBay(7), ['roll'])
  assert.throws(() => advance(g, ['port']))
  assert.throws(() => advance(g, ['sail', 0]))
  const arrived = advance(g, ['sail', 15])
  const port = advance(arrived, ['port'])
  assert.equal(tally(port, 0).points, 2)
  assert.equal(total(port.crews[0].cargo), total(arrived.crews[0].cargo) - 3)
  port.crews[0].cargo.ore += 2
  assert.throws(() => advance(port, ['light', 15]))
  const richer = structuredClone(g)
  richer.crews[0].cargo.ore++
  const light = advance(richer, ['light', 20])
  assert.equal(tally(light, 0).points, 3)
  assert.equal(light.board[20].level, 2)
  assert.equal(light.crews[0].cargo.ore, 0)
  assert.throws(() => advance(richer, ['light', 3]))
  for (const k of [3, 10]) {
    g.crews[0].ship = k
    assert.equal(has(g, ['port']), false)
  }
  arrived.crews[0].cargo.wood = 0
  assert.throws(() => advance(arrived, ['port']))
})
test('A delivery rotates only that market order. The dock has a better exchange rate', () => {
  const g = doMoves(startBay(7), ['play', 'wind'], ['roll'], ['sail', 15], ['sail', 10])
  const contract = g.contracts[0]
  assert.equal(price(g), 2)
  g.crews[0].cargo = bundle(orders[contract])
  const delivered = advance(g, ['deliver'])
  assert.equal(total(delivered.crews[0].cargo), 0)
  assert.equal(tally(delivered, 0).points, 4)
  assert.equal(delivered.contracts[1], g.contracts[1])
  assert.notEqual(contract, delivered.contracts[0])
  assert.deepEqual(delivered.contracts.slice().sort(), [0, 1, 2, 3, 4])
  assert.throws(() => advance(delivered, ['deliver']))
  const request: Action = ['trade', 'wood', 'ore', -1]
  g.crews[0].cargo = bundle(['wood', 'wood'])
  const swapped = advance(g, request)
  assert.deepEqual(swapped.crews[0].cargo, bundle(['ore']))
  g.crews[0].ship = 15
  assert.equal(price(g), 3)
  assert.throws(() => advance(g, request))
  g.crews[0].cargo.wood++
  assert.deepEqual(advance(g, request).crews[0].cargo, bundle(['ore']))
})
test('Trade with another captain conserves resources, never trades away a human cargo without consent and cannot repeat', () => {
  const g = advance(startBay(7), ['roll'])
  const offer = actions(g).find((a) => a[0] === 'trade' && a[3] === 1)!
  assert.ok(offer)
  const sums = (state: Bay) => goods.map((k) => state.crews.reduce((a, p) => a + p.cargo[k], 0))
  const result = advance(g, offer)
  assert.deepEqual(sums(result), sums(g))
  assert.notDeepEqual(result.crews[0].cargo, g.crews[0].cargo)
  assert.notDeepEqual(result.crews[1].cargo, g.crews[1].cargo)
  assert.equal(
    actions(result).some((a) => a[0] === 'trade'),
    false,
  )
  const bot = doMoves(result, ['end'], ['roll'])
  assert.ok(actions(bot).every((a) => a[0] !== 'trade' || a[3] !== 0))
})
test('Cards work before and after the dice. An older copy stays playable and a passive point remains private', () => {
  const g = startBay(7)
  const wind = advance(g, ['play', 'wind'])
  assert.equal(wind.moves, 2)
  assert.throws(() => advance(wind, ['play', 'watch', 3]))
  assert.deepEqual(advance(wind, ['roll']).dice, advance(g, ['roll']).dice)
  const watch = advance(g, ['play', 'watch', 3])
  assert.equal(watch.weather, 3)
  assert.equal(total(watch.crews[0].cargo), 6)
  const after = advance(g, ['roll'])
  after.deck.push('harvest')
  const drawn = advance(after, ['buy'])
  assert.throws(() => advance(drawn, ['buy']))
  assert.throws(() => advance(drawn, ['play', 'harvest', 'wood']))
  assert.ok(has(drawn, ['play', 'wind']))
  after.crews[0].hand.push('harvest')
  const copies = doMoves(after, ['buy'], ['play', 'harvest', 'clay'])
  assert.equal(copies.crews[0].cargo.clay, after.crews[0].cargo.clay + 2)
  assert.equal(copies.crews[0].hand.filter((c) => c === 'harvest').length, 1)
  after.deck.push('star')
  const vp = advance(after, ['buy'])
  assert.equal(tally(vp, 0).visible, 1)
  assert.equal(tally(vp, 0).points, 2)
  after.deck = []
  assert.throws(() => advance(after, ['buy']))
  assert.deepEqual(advance(startBay(119), ['play', 'supplies']).crews[0].cargo, {
    wood: 2,
    clay: 2,
    ore: 1,
    wool: 1,
    grain: 1,
  })
})
test('Finishes the round fairly, counts private points, breaks ties with beacons and hard-stops at the round limit', () => {
  let g = startBay(1)
  g.crews[0].deliveries = 4
  g.crews[0].hand = ['star', 'star']
  assert.equal(tally(g, 0).points, goal)
  assert.ok(lastRound(g))
  for (let i = 0; i < 4; i++) {
    assert.equal(seat(g), i)
    assert.notEqual(g.phase, 'over')
    g = advance(g, ['roll'])
    if (g.phase === 'storm') g = advance(g, actions(g)[0])
    g = advance(g, ['end'])
  }
  assert.equal(g.phase, 'over')
  assert.deepEqual(winners(g), [0])
  assert.deepEqual(actions(g), [])
  assert.throws(() => advance(g, ['end']))
  g.crews[1].deliveries = 4
  g.board[0].level = 2
  assert.deepEqual(winners(g), [1])
  g.crews[2].deliveries = 4
  g.board[3].level = 2
  assert.deepEqual(winners(g), [1, 2])
  const last = advance(startBay(7), ['roll'])
  last.turn = roundLimit * 4 - 1
  const cap = advance(last, ['end'])
  assert.equal(round(cap), roundLimit)
  assert.deepEqual(winners(cap), [0, 1, 2, 3])
})
test('Saved games replay accepted inputs, including a bot turn and a pending storm. Reject invalid or oversized saves', () => {
  const g = doMoves(startBay(1), ['roll'])
  assert.deepEqual(restore(encode(g)), g)
  const next = doMoves(g, ['storm', 3], ['end'], ['roll'])
  assert.deepEqual(restore(encode(next)), next)
  for (const raw of [
    '',
    'not json',
    '{}',
    '{"seed":-5,"moves":[]}',
    '{"seed":1,"moves":[["end"]]}',
    '{"seed":1,"moves":[["roll"],["storm",10]]}',
    JSON.stringify({ seed: 1, moves: Array(541).fill(['roll']) }),
  ])
    assert.equal(restore(raw), null)
})
test('A captain cannot exploit future draws, future rolls or the contents of another hand', () => {
  const g = advance(startBay(7), ['roll'])
  g.turn = 2
  const before = decide(g)
  g.seed = 983464
  g.deck.reverse()
  g.crews[0].hand = ['star', 'star']
  assert.deepEqual(decide(g), before)
})
test('Seeded tournaments terminate with all actions legal, bounded inventories and reproducible scores', () => {
  const used = new Set<string>()
  const win = new Set<number>()
  for (let i = 0; i < 64; i++) {
    let g = startBay(Math.imul(92409207, i) >>> 0)
    while (g.phase !== 'over') {
      const choice = decide(g)
      assert.ok(has(g, choice))
      if (choice[0] === 'trade') assert.notEqual(choice[3], 0)
      used.add(choice[0] === 'play' ? choice[1] : choice[0])
      g = advance(g, choice)
      assert.ok(g.log.length <= 540)
      for (const p of g.crews) {
        assert.ok(sites[p.ship])
        for (const k of goods) assert.ok(Number.isInteger(p.cargo[k]) && p.cargo[k] >= 0)
      }
    }
    for (const w of winners(g)) win.add(w)
    assert.ok(winners(g).length)
    const draws =
      g.deck.length +
      g.crews.reduce((a, p) => a + p.hand.length, 0) +
      g.log.filter((e) => e.action[0] === 'play').length
    assert.equal(draws, 28)
    if (i < 3) assert.deepEqual(restore(encode(g)), g)
  }
  assert.equal(win.size, 4)
  for (const key of [
    'roll',
    'storm',
    'port',
    'light',
    'deliver',
    'sail',
    'trade',
    'buy',
    'wind',
    'watch',
    'harvest',
    'supplies',
  ])
    assert.ok(used.has(key), key)
})
