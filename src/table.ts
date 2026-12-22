export const goods = ['Lumber', 'Brick', 'Wool', 'Grain', 'Ore']
export const costs = {
  Road: [1, 1, 0, 0, 0],
  Settlement: [1, 1, 1, 1, 0],
  City: [0, 0, 0, 2, 3],
  Development: [0, 0, 1, 1, 1],
}
export const cards = ['Knight', 'Two roads', 'Harvest', 'Monopoly', 'Point']
export const empty = () => [0, 0, 0, 0, 0]
export const total = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const covers = (a: number[], b: number[]) => a.every((n, i) => n >= b[i])
const check = (ok: unknown, msg = 'That move is unavailable.') => {
  if (!ok) throw Error(msg)
}
export function random(n: number) {
  const pool = 2 ** 32,
    limit = pool - (pool % n)
  let x
  do {
    x = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (x >= limit)
  return x % n
}
export function player(name: string, key: string) {
  name = name.trim().slice(0, 20)
  check(name, 'Choose a name.')
  return {
    name,
    key,
    hand: empty(),
    dev: empty(),
    fresh: empty(),
    roads: 2,
    towns: 2,
    cities: 0,
    knights: 0,
    owed: 0,
  }
}
type Player = ReturnType<typeof player>
type Phase = 'lobby' | 'setup' | 'roll' | 'produce' | 'discard' | 'rob' | 'play' | 'won'
type Offer = { to: number; give: number[]; get: number[] }
export type Table = {
  code: string
  players: Player[]
  phase: Phase
  turn: number
  round: number
  dice: number[]
  bank: number[]
  deck: number[]
  road: number
  army: number
  played: boolean
  offer: Offer | null
  log: string[]
  version: number
}
export function create(code: string, name: string, key: string): Table {
  const deck = [14, 2, 2, 2, 5].flatMap((n, i) => Array(n).fill(i))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return {
    code,
    players: [player(name, key)],
    phase: 'lobby',
    turn: 0,
    round: 1,
    dice: [],
    bank: empty().fill(19),
    deck,
    road: -1,
    army: -1,
    played: false,
    offer: null,
    log: [],
    version: 0,
  }
}
export function join(t: Table, name: string, key: string) {
  check(typeof key === 'string' && /^[a-zA-Z0-9-]{16,64}$/.test(key), 'Invalid seat.')
  const i = t.players.findIndex((p) => p.key === key)
  if (i >= 0) return i
  check(t.phase === 'lobby' && t.players.length < 4, 'That table is full or already playing.')
  const p = player(name, key)
  check(
    !t.players.some((x) => x.name.toLowerCase() === p.name.toLowerCase()),
    'That name is taken.',
  )
  t.version++
  return t.players.push(p) - 1
}
export function view(t: Table, seat: number) {
  const { deck, players, ...pub } = t
  return {
    ...pub,
    seat,
    remaining: deck.length,
    players: players.map(({ key, hand, dev, fresh, ...p }, i) => {
      const mine = i === seat
      const points = p.towns + p.cities * 2 + (t.road === i ? 2 : 0) + (t.army === i ? 2 : 0)
      return {
        ...p,
        count: total(hand),
        backs: total(dev) + total(fresh),
        points,
        score: points + (mine || t.phase === 'won' ? dev[4] + fresh[4] : 0),
        hand: mine ? hand : [],
        dev: mine ? dev : [],
        fresh: mine ? fresh : [],
      }
    }),
  }
}
export type View = ReturnType<typeof view>
export type Move = {
  type: string
  who?: number
  give?: number[]
  get?: number[]
  item?: number
  build?: keyof typeof costs
  rows?: number[][]
}
function bundle(a: unknown): number[] {
  check(
    Array.isArray(a) &&
      a.length === 5 &&
      Array.from(a).every((x) => Number.isInteger(x) && x >= 0 && x <= 19),
    'Check the card counts.',
  )
  return a as number[]
}
function pay(from: number[], to: number[], a: number[]) {
  check(covers(from, a), 'Not enough cards.')
  a.forEach((v, i) => {
    from[i] -= v
    to[i] += v
  })
}
export function move(previous: Table, seat: number, m: Move, die = () => random(6) + 1) {
  check(m && typeof m.type === 'string' && (m.who === undefined || Number.isInteger(m.who)))
  const t = structuredClone(previous),
    p = t.players[seat],
    active = t.players[t.turn],
    target = t.players[m.who ?? -1]
  const isTurn = seat === t.turn,
    playing = t.phase === 'play',
    host = seat === 0
  const log = (msg: string) => {
    t.log = [msg, ...t.log].slice(0, 18)
  }
  check(p && t.phase !== 'won')
  t.version++
  if (t.offer) {
    const o = t.offer
    check(
      (isTurn && m.type === 'cancel') || (seat === o.to && ['accept', 'decline'].includes(m.type)),
      'Resolve the open trade first.',
    )
    if (m.type === 'accept') {
      pay(active.hand, p.hand, o.give)
      pay(p.hand, active.hand, o.get)
      log(active.name + ' traded with ' + p.name + '.')
    } else log('Trade closed.')
    t.offer = null
    return t
  }
  switch (m.type) {
    case 'start':
      check(host && t.phase === 'lobby' && t.players.length >= 3, 'Gather 3 or 4 players first.')
      t.phase = 'setup'
      break
    case 'remove':
      check(host && t.phase === 'lobby' && target && m.who !== 0)
      t.players.splice(m.who!, 1)
      break
    case 'deal': {
      check(isTurn && (t.phase === 'setup' || t.phase === 'produce'))
      const setup = t.phase === 'setup'
      check(Array.isArray(m.rows) && m.rows.length === t.players.length)
      const rows = Array.from(m.rows!, bundle)
      if (setup)
        check(
          rows.every((a) => total(a) <= 3),
          'Up to three starting cards per player.',
        )
      else
        check(
          rows.every((a) => total(a) <= 8),
          'Check the producing hexes.',
        )
      goods.forEach((g, i) => {
        const demand = rows.filter((a) => a[i] > 0)
        if (total(rows.map((a) => a[i])) > t.bank[i]) {
          for (const row of demand) row[i] = demand.length === 1 ? t.bank[i] : 0
          log('Shortage of ' + g.toLowerCase() + '.')
        }
      })
      rows.forEach((a, i) => pay(t.bank, t.players[i].hand, a))
      log(setup ? 'Starting hands dealt.' : 'Distributed ' + total(rows.map(total)) + ' cards.')
      t.phase = setup ? 'roll' : 'play'
      break
    }
    case 'roll':
      check(isTurn && t.phase === 'roll')
      t.dice = [die(), die()]
      log(p.name + ' rolled ' + total(t.dice) + '.')
      if (total(t.dice) === 7) {
        t.players.forEach((x) => {
          x.owed = total(x.hand) > 7 ? Math.floor(total(x.hand) / 2) : 0
        })
        t.phase = t.players.some((x) => x.owed) ? 'discard' : 'rob'
      } else t.phase = 'produce'
      break
    case 'discard': {
      check(
        t.phase === 'discard' && p.owed && total(bundle(m.give)) === p.owed,
        'Check how many to return.',
      )
      pay(p.hand, t.bank, m.give!)
      p.owed = 0
      if (t.players.every((x) => !x.owed)) t.phase = 'rob'
      break
    }
    case 'rob': {
      check(isTurn && t.phase === 'rob')
      if (m.who !== -1) {
        check(target && p !== target && total(target.hand))
        const choices = target.hand.flatMap((n, i) => Array(n).fill(i))
        const i = choices[random(choices.length)]
        target.hand[i]--
        p.hand[i]++
        log(p.name + ' took one card from ' + target.name + '.')
      } else log(p.name + ' moved the robber.')
      t.phase = t.dice.length ? 'play' : 'roll'
      break
    }
    case 'buy': {
      const b = m.build!
      check(isTurn && playing && typeof b === 'string' && Object.hasOwn(costs, b))
      pay(p.hand, t.bank, costs[b])
      if (b === 'Road') {
        check(p.roads < 15, 'No roads left.')
        p.roads++
      }
      if (b === 'Settlement') {
        check(p.towns < 5, 'No settlements left.')
        p.towns++
      }
      if (b === 'City') {
        check(p.towns > 0 && p.cities < 4, 'Upgrade an existing settlement.')
        p.towns--
        p.cities++
      }
      if (b === 'Development') {
        check(t.deck.length, 'Empty deck.')
        p.fresh[t.deck.pop()!]++
      }
      log(p.name + (b === 'Development' ? ' drew a card.' : ' built a ' + b.toLowerCase() + '.'))
      break
    }
    case 'port':
    case 'offer': {
      check(isTurn && playing)
      const a = bundle(m.give),
        b = bundle(m.get)
      check(
        total(a) && total(b) && covers(p.hand, a) && a.every((x, i) => !x || !b[i]),
        'Offer different resources on each side.',
      )
      if (m.type === 'port') {
        check(
          a.filter(Boolean).length === 1 && [2, 3, 4].includes(total(a)) && total(b) === 1,
          'Give 2, 3 or 4 alike for one resource.',
        )
        pay(p.hand, t.bank, a)
        pay(t.bank, p.hand, b)
        log(p.name + ' traded with the bank.')
      } else {
        check(target && target !== p)
        t.offer = { to: m.who!, give: a, get: b }
      }
      break
    }
    case 'use': {
      const i = m.item!
      check(
        isTurn &&
          (playing || t.phase === 'roll') &&
          !t.played &&
          Number.isInteger(i) &&
          i >= 0 &&
          i < 4 &&
          p.dev[i] > 0,
      )
      p.dev[i]--
      t.played = true
      if (i === 0) {
        p.knights++
        t.phase = 'rob'
        if (p.knights >= 3 && p.knights > (t.players[t.army]?.knights ?? 0)) t.army = seat
      }
      if (i === 1) {
        check(p.roads < 15)
        p.roads = Math.min(15, p.roads + 2)
      }
      if (i === 2) {
        check(total(bundle(m.get)) === Math.min(2, total(t.bank)), 'Pick two available resources.')
        pay(t.bank, p.hand, m.get!)
      }
      if (i === 3) {
        const k = m.who!
        check(Number.isInteger(k) && k >= 0 && k < 5)
        for (const x of t.players)
          if (x !== p) {
            p.hand[k] += x.hand[k]
            x.hand[k] = 0
          }
      }
      log(p.name + ' played ' + cards[i] + '.')
      break
    }
    case 'road':
      check(
        host && ['roll', 'play'].includes(t.phase) && (m.who === -1 || target?.roads >= 5),
        'Choose someone with five or more roads.',
      )
      t.road = m.who!
      log('Longest road updated.')
      break
    case 'end':
      check(playing && isTurn)
      p.fresh.forEach((n, i) => (p.dev[i] += n))
      p.fresh = empty()
      t.turn = (t.turn + 1) % t.players.length
      if (t.turn === 0) t.round++
      t.dice = []
      t.played = false
      t.phase = 'roll'
      break
    default:
      throw Error('Unknown move.')
  }
  if (view(t, t.turn).players[t.turn].score >= 10) {
    t.phase = 'won'
    log(t.players[t.turn].name + ' won!')
  }
  return t
}
