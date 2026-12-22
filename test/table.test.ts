import test from 'node:test'
import assert from 'node:assert/strict'
import { create, move, view, join, total, empty, type Table } from '../src/table.ts'
import { Session, openRoom } from '../src/session.ts'

const key = (n: number) => String(n).repeat(20)
function table() {
  let t = create('PINES2', 'A', key(1))
  join(t, 'B', key(2))
  join(t, 'C', key(3))
  t = move(t, 0, { type: 'start' })
  return move(t, 0, {
    type: 'deal',
    rows: [
      [1, 1, 1, 0, 0],
      [1, 0, 0, 1, 1],
      [0, 0, 1, 1, 1],
    ],
  })
}
function checkSupply(t: Table) {
  for (let i = 0; i < 5; i++) assert.equal(t.bank[i] + total(t.players.map((p) => p.hand[i])), 19)
}
test('host starts a 3 or 4 seat table and existing seats can return', () => {
  const t = table()
  assert.equal(join(t, 'B', key(2)), 1)
  assert.throws(() => join(t, 'D', key(4)))
  assert.throws(() => move(t, 1, { type: 'roll' }))
  assert.equal(t.deck.length, 25)
  assert.deepEqual(
    empty().map((_, i) => t.deck.filter((x) => x === i).length),
    [14, 2, 2, 2, 5],
  )
  checkSupply(t)
})
test('only the owner gets hand details and hidden points', () => {
  const t = table()
  t.players[0].fresh[4] = 1
  const guest = view(t, 1)
  assert.equal(guest.players[0].score, 2)
  assert.equal(view(t, 0).players[0].score, 3)
  assert.deepEqual(guest.players[0].hand, [])
  assert.deepEqual(guest.players[0].fresh, [])
  assert.equal('deck' in guest, false)
  for (const p of t.players) assert.ok(!JSON.stringify(guest).includes(p.key))
})
test('a roll pays all seats once, buildings return resources, upgrades replace towns', () => {
  let t = move(table(), 0, { type: 'roll' }, () => 4)
  assert.throws(() => move(t, 0, { type: 'roll' }))
  t = move(t, 0, { type: 'deal', rows: [[0, 0, 0, 3, 3], empty(), empty()] })
  t = move(t, 0, { type: 'buy', build: 'Settlement' })
  t = move(t, 0, { type: 'buy', build: 'City' })
  assert.equal(view(t, 0).players[0].score, 4)
  assert.equal(t.players[0].towns, 2)
  assert.throws(() => move(t, 0, { type: 'buy', build: 'Road' }))
  checkSupply(t)
})
test('a seven waits for all discards, stealing is a transfer', () => {
  let t = table()
  for (const p of t.players) {
    p.hand[0] += 6
    t.bank[0] -= 6
  }
  const dice = [3, 4]
  t = move(t, 0, { type: 'roll' }, () => dice.pop()!)
  assert.equal(t.phase, 'discard')
  assert.throws(() => move(t, 0, { type: 'rob', who: 1 }))
  for (let i = 0; i < 3; i++) t = move(t, i, { type: 'discard', give: [4, 0, 0, 0, 0] })
  t = move(t, 0, { type: 'rob', who: 1 })
  assert.equal(total(t.players[0].hand), 6)
  assert.equal(total(t.players[1].hand), 4)
  checkSupply(t)
})
test('an accepted exchange is atomic and only the recipient can accept', () => {
  const t = table()
  t.phase = 'play'
  const o = move(t, 0, { type: 'offer', who: 1, give: [0, 1, 0, 0, 0], get: [0, 0, 0, 0, 1] })
  assert.throws(() => move(o, 2, { type: 'accept' }))
  assert.throws(() => move(o, 0, { type: 'end' }))
  const n = move(o, 1, { type: 'accept' })
  assert.equal(n.players[0].hand[4], 1)
  assert.equal(o.players[0].hand[4], 0)
  checkSupply(n)
})
test('rejects invalid counts, illegal purchases, bad port trades and stale actions', () => {
  const t = table()
  t.phase = 'play'
  for (const give of [[-1, 2, 0, 0, 0], [1, 1, 0, 0, 0], [0.5, 0, 0, 0, 0], [], Array(5)]) {
    assert.throws(() => move(t, 0, { type: 'port', give, get: [0, 0, 0, 1, 0] }))
  }
  assert.throws(() => move(t, 0, { type: 'buy', build: 'constructor' as any }))
  const s = new Session({ ...openRoom('A'), table: t }, () => {})
  let error = ''
  const c = { open: true, send: (m: any) => (error = m.error) } as any
  s.clients.set(c, key(2))
  s.receive(c, { version: t.version - 1, move: { type: 'end' } })
  assert.match(error, /changed/)
})
test('new development cards must wait and only one can be played', () => {
  let t = table()
  t.turn = 2
  t.phase = 'play'
  t.deck = [0]
  t = move(t, 2, { type: 'buy', build: 'Development' })
  assert.throws(() => move(t, 2, { type: 'use', item: 0 }))
  t = move(t, 2, { type: 'end' })
  assert.equal(t.round, 2)
  t.turn = 2
  t.players[2].knights = 2
  t.players[2].dev[1] = 1
  t = move(t, 2, { type: 'use', item: 0 })
  assert.equal(t.army, 2)
  t = move(t, 2, { type: 'rob', who: -1 })
  assert.equal(t.phase, 'roll')
  assert.throws(() => move(t, 2, { type: 'use', item: 1 }))
  checkSupply(t)
})
test('short supply, road scoring and a hidden winning point', () => {
  let t = table()
  t.phase = 'produce'
  t.bank[0] = 1
  t = move(t, 0, { type: 'deal', rows: [[1, 0, 0, 0, 0], [1, 0, 0, 0, 0], empty()] })
  assert.equal(t.bank[0], 1)
  t.players[0].roads = 5
  t.players[0].towns = 3
  t.players[0].cities = 2
  t.players[0].fresh[4] = 1
  t = move(t, 0, { type: 'road', who: 0 })
  assert.equal(t.phase, 'won')
  assert.equal(view(t, 2).players[0].score, 10)
})
test('one phone switches seats privately, undo restores the prior turn', () => {
  const s = new Session({ ...openRoom('A', true), table: table() }, () => {})
  s.save.table!.phase = 'play'
  s.publish()
  s.send({ type: 'end' })
  assert.equal(s.v?.seat, 1)
  assert.equal(s.hidden, true)
  s.undo()
  assert.equal(s.v?.seat, 0)
})

test('four players can use a harbor, collect a harvest and call a monopoly', () => {
  let t = create('ABC234', 'A', key(1))
  for (const i of [2, 3, 4]) join(t, String(i), key(i))
  assert.throws(() => join(t, 'E', key(5)))
  t = move(t, 0, { type: 'start' })
  t = move(t, 0, {
    type: 'deal',
    rows: [[2, 1, 0, 0, 0], ...Array.from({ length: 3 }, () => [0, 0, 1, 1, 0])],
  })
  t.phase = 'play'
  t.players[0].dev[2] = 1
  t = move(t, 0, { type: 'use', item: 2, get: [0, 0, 0, 0, 2] })
  t = move(t, 0, { type: 'port', give: [2, 0, 0, 0, 0], get: [0, 0, 0, 1, 0] })
  t = move(t, 0, { type: 'end' })
  t.players[1].dev[3] = 1
  t = move(t, 1, { type: 'use', item: 3, who: 3 })
  assert.equal(t.players[1].hand[3], 4)
  assert.equal(t.players[0].hand[3], 0)
  checkSupply(t)
})
