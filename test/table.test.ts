import test from 'node:test'
import assert from 'node:assert/strict'
import {
  create,
  move,
  view,
  shuffle,
  distribution,
  join,
  newKey,
  random,
  type Table,
  type Card,
  type Move,
} from '../src/table.ts'

const key = (n: number) => String(n).repeat(32)
const lobby = () => {
  const t = create('Pol', key(1))
  join(t, 'Andrea', key(2))
  join(t, 'Carlos', key(3))
  return t
}
const start = () => move(lobby(), 0, { type: 'start', first: 0 })
function actions(t: Table, values = [4, 3]) {
  return move(t, t.turn, { type: 'roll' }, () => values.shift()!)
}
const card = (t: Table, type: Card, seat = 0) => {
  const i = t.deck.indexOf(type)
  assert.ok(i >= 0)
  t.deck.splice(i, 1)
  t.players[seat].hand.push({ type, bought: 0, id: 25 - t.deck.length })
}

test('Room membership has stable, private credentials and unique names', () => {
  const t = create('Pol', key(1))
  assert.throws(() => move(t, 0, { type: 'start', first: 0 }), /count/)
  assert.throws(() => join(t, '  ', key(2)), /name/)
  assert.throws(() => join(t, 'POL', key(2)), /taken/)
  assert.throws(() => join(t, 'Paz', key(1)), /seat/)
  assert.throws(() => join(t, 'Paz', 'guest'), /seat/)
  join(t, 'Paz', key(2))
  join(t, 'Cris', key(3))
  assert.equal(join(t, 'Paz', key(2)), 1)
  assert.equal(join(t, 'Isma', key(4)), 3)
  assert.throws(() => join(t, 'Dani', key(5)), /full/)
  assert.throws(() => move(t, 1, { type: 'remove', who: 0 }))
  assert.throws(() => move(t, 1, { type: 'start', first: 0 }))
  const t2 = move(t, 0, { type: 'remove', who: 2 })
  assert.equal(t2.players.length, 3)
  const t3 = move(t2, 1, { type: 'rename', name: 'Alba' })
  assert.equal(t3.players[1].name, 'Alba')
  const game = move(t3, 0, { type: 'start', first: 1 })
  assert.equal(join(game, 'Carlos', key(2)), 1)
  assert.throws(() => join(game, 'Lucía', key(9)), /inProgress/)
})

test('All 25 cards use the exact finite distribution', () => {
  for (let n = 0; n < 50; n++) {
    const deck = shuffle()
    assert.equal(deck.length, 25)
    for (const [type, count] of Object.entries(distribution))
      assert.equal(deck.filter((c) => c === type).length, count)
    assert.ok(random(6) < 6)
    assert.match(newKey(), /^[a-f0-9]{32}$/)
  }
})

test('A 7, ordinary roll and turn handoff require no digital resources', () => {
  for (const a of [1, 2, 3, 4, 5, 6])
    for (const b of [1, 2, 3, 4, 5, 6]) {
      const t = actions(start(), [a, b])
      assert.deepEqual(t.dice, [a, b])
      assert.equal(t.phase, 'actions')
      assert.throws(() => move(t, 0, { type: 'roll' }))
      for (const type of ['deal', 'rob', 'trade', 'buyResource', 'build', 'discard'])
        assert.throws(() => move(t, 0, { type } as unknown as Move))
      const next = move(t, 0, { type: 'end' })
      assert.equal(next.turn, 1)
      assert.equal(next.dice, null)
      assert.equal(next.phase, 'roll')
    }
})

test('No purchase or pass before rolling, no actions by spectators', () => {
  const game = start()
  for (const type of ['buy', 'end'] as const) assert.throws(() => move(game, 0, { type }), /roll/)
  for (const type of ['buy', 'end', 'play', 'roll'] as const)
    assert.throws(() => move(game, 1, { type, id: 1 }), /wait/)
})

test('Draws are private, stackable and playable next turn only', () => {
  let game = actions(start())
  game.deck.push(game.deck.splice(game.deck.indexOf('knight'), 1)[0])
  const first = move(game, 0, { type: 'buy' })
  assert.equal(first.players[0].hand[0].type, 'knight')
  assert.throws(() => move(first, 0, { type: 'play', id: 1 }), /new/)
  assert.equal(view(first, 2).players[0].count, 1)
  assert.deepEqual(view(first, 2).hand, [])
  assert.equal(game.deck.length, 25)
  for (let i = 0; i < 25; i++) game = move(game, 0, { type: 'buy' })
  assert.equal(game.deck.length, 0)
  assert.equal(view(game, 0).players[0].score, 7)
  assert.equal(view(game, 1).players[0].score, 2)
  const other = JSON.stringify(view(game, 1))
  for (const p of game.players) assert.ok(!other.includes(p.key))
  for (const secret of ['"deck"', '"type":"point"', '"type":"knight"', '"bought"'])
    assert.ok(!other.includes(secret))
  assert.throws(() => move(game, 0, { type: 'buy' }), /empty/)
  game = move(game, 0, { type: 'end' })
  for (let i = 1; i <= 2; i++) game = move(actions(game), i, { type: 'end' })
  assert.equal(game.round, 2)
  assert.equal(move(game, 0, { type: 'play', id: 1 }).players[0].knights, 1)
})

test('A single non-victory card may be played before or after dice', () => {
  for (const type of ['roads', 'monopoly', 'plenty', 'knight'] as const) {
    for (const early of [false, true]) {
      const t = early ? start() : actions(start())
      card(t, type)
      card(t, 'knight')
      const used = move(t, 0, { type: 'play', id: 1 })
      assert.equal(used.players[0].hand.length, 1)
      assert.equal(used.lastPlay?.type, type)
      assert.equal(used.phase, t.phase)
      assert.throws(() => move(early ? actions(used) : used, 0, { type: 'play', id: 2 }), /used/)
    }
  }
  const t = start()
  card(t, 'point')
  assert.throws(() => move(t, 0, { type: 'play', id: 1 }), /point/)
})

test('Knight bonus is earned at three and transferred only on a strict lead', () => {
  let t = start()
  t.players[0].knights = 2
  t.players[1].knights = 2
  card(t, 'knight')
  card(t, 'knight', 1)
  card(t, 'knight', 1)
  t = move(t, 0, { type: 'play', id: 1 })
  assert.equal(t.army, 0)
  assert.equal(view(t, 1).players[0].score, 4)
  t = move(actions(t), 0, { type: 'end' })
  t = move(t, 1, { type: 'play', id: 2 })
  assert.equal(t.army, 0)
  for (const i of [1, 2, 0]) t = move(actions(t), i, { type: 'end' })
  t = move(t, 1, { type: 'play', id: 3 })
  assert.equal(t.army, 1)
  assert.equal(view(t, 0).players[0].score, 2)
})

test('The host confirms the active player’s victory including hidden points, even on a fresh draw', () => {
  const game = actions(start())
  const scores: Move = { type: 'scores', board: [7, 12, 4], road: 0, finish: true }
  assert.throws(() => move(game, 1, scores), /host/)
  assert.throws(() => move(game, 0, scores), /win/)
  assert.throws(() => move(game, 0, { ...scores, board: [2, 3] }), /score/)
  assert.throws(() => move(game, 0, { ...scores, road: 27 }), /score/)
  assert.throws(() => move(game, 0, { ...scores, board: [2, NaN, 3] }), /score/)
  game.deck.push(game.deck.splice(game.deck.indexOf('point'), 1)[0])
  const paid = move(game, 0, { type: 'buy' })
  const intermediate = move(paid, 0, { ...scores, finish: false })
  assert.equal(view(intermediate, 1).players[0].score, 9)
  assert.equal(view(intermediate, 0).players[0].score, 10)
  const won = move(intermediate, 0, scores)
  assert.equal(won.phase, 'won')
  assert.equal(view(won, 2).players[0].score, 10)
  assert.deepEqual(view(won, 2).hand, [])
  assert.throws(() => move(won, 0, { type: 'end' }))
})

test('A long physical game keeps card totals and turn order intact', () => {
  let t = lobby()
  join(t, 'Paz', key(4))
  t = move(t, 0, { type: 'start', first: 3 })
  for (let i = 0; i < 160; i++) {
    const seat = t.turn
    assert.equal(seat, (3 + i) % 4)
    assert.equal(t.round, 1 + Math.floor(i / 4))
    const play = t.players[seat].hand.find((c) => c.type !== 'point')
    t = actions(t)
    if (play) t = move(t, seat, { type: 'play', id: play.id })
    if (t.deck.length) t = move(t, seat, { type: 'buy' })
    t = move(t, seat, { type: 'end' })
  }
  assert.equal(
    t.players.reduce((n, p) => n + p.knights, 0),
    14,
  )
  assert.equal(t.players.flatMap((p) => p.hand).length, 5)
  assert.equal(t.deck.length, 0)
})
test('All five landmarks are unique and stay secret until the winner is confirmed', () => {
  let game = actions(start())
  for (let i = 0; i < 25; i++) game = move(game, 0, { type: 'buy' })
  const points = view(game, 0).hand.filter((c) => c.type === 'point')
  assert.deepEqual(points.map((c) => c.landmark).sort(), [
    'church',
    'hall',
    'library',
    'market',
    'university',
  ])
  assert.equal(view(game, 0).players[0].secret, 5)
  assert.equal(view(game, 1).players[0].secret, 0)
  assert.equal(view(game, 1).players[0].count, 25)
  assert.ok(!JSON.stringify(view(game, 1)).includes('landmark'))
  const ended = move(game, 0, { type: 'scores', board: [5, 4, 3], road: null, finish: true })
  assert.equal(view(ended, 1).players[0].score, 10)
})
