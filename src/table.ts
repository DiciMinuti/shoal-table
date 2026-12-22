// The physical table owns the board and resources. This module owns only the
// turn, two dice, the shared development deck and a small score sheet.
export const cards = ['knight', 'point', 'plenty', 'roads', 'monopoly'] as const
export type Card = (typeof cards)[number]
export const distribution: Record<Card, number> = {
  knight: 14,
  point: 5,
  plenty: 2,
  roads: 2,
  monopoly: 2,
}
export const landmarks = ['library', 'church', 'market', 'hall', 'university'] as const
export type Landmark = (typeof landmarks)[number]
export type HandCard = { type: Card; bought: number; id: number; landmark?: Landmark }
export type Dice = [number, number]
type Player = {
  key: string
  name: string
  hand: HandCard[]
  knights: number
  board: number
}
type Phase = 'lobby' | 'roll' | 'actions' | 'won'
export type Table = {
  id: string
  version: number
  phase: Phase
  players: Player[]
  starter: number
  turn: number
  turnNumber: number
  round: number
  dice: Dice | null
  deck: Card[]
  army: number | null
  road: number | null
  played: Card | null
  lastPlay: { type: Card; who: number; version: number; gainedArmy: boolean } | null
}
export type Move =
  | { type: 'start'; first: number }
  | { type: 'remove'; who: number }
  | { type: 'rename'; name: string }
  | { type: 'buy' }
  | { type: 'roll' }
  | { type: 'end' }
  | { type: 'play'; id: number }
  | { type: 'scores'; board: number[]; road: number | null; finish: boolean }

export type Problem =
  | 'name'
  | 'taken'
  | 'full'
  | 'inProgress'
  | 'seat'
  | 'wait'
  | 'empty'
  | 'stale'
  | 'locked'
  | 'score'
  | 'win'
  | 'count'
  | 'used'
  | 'new'
  | 'roll'
  | 'point'
  | 'host'
function ensure(ok: unknown, code: Problem = 'locked'): asserts ok {
  if (!ok) throw new Error(code)
}

export function random(n: number) {
  const limit = 2 ** 32 - (2 ** 32 % n)
  const value = new Uint32Array(1)
  do {
    crypto.getRandomValues(value)
  } while (value[0] >= limit)
  return value[0] % n
}
export function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
export function shuffle() {
  const deck = cards.flatMap((c) => Array<Card>(distribution[c]).fill(c))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
export function cleanName(value: string) {
  ensure(typeof value === 'string' && value.length <= 80, 'name')
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  ensure(
    name.length > 0 && name.length <= 18 && !/[\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(name),
    'name',
  )
  return name
}
const makePlayer = (name: string, key: string): Player => ({
  name: cleanName(name),
  key,
  hand: [],
  knights: 0,
  board: 2,
})

export function create(name: string, key: string): Table {
  return {
    id: newKey(),
    version: 0,
    phase: 'lobby',
    players: [makePlayer(name, key)],
    starter: 0,
    turn: 0,
    turnNumber: 0,
    round: 1,
    dice: null,
    deck: shuffle(),
    army: null,
    road: null,
    played: null,
    lastPlay: null,
  }
}

const unique = (t: Table, name: string, seat = -1) => {
  ensure(
    !t.players.some((p, i) => i !== seat && p.name.toLowerCase() === name.toLowerCase()),
    'taken',
  )
}

// Reconnecting an existing seat never consumes a second place.
export function join(t: Table, name: string, key: string) {
  ensure(typeof key === 'string' && /^[a-f0-9]{32}$/.test(key), 'seat')
  const seat = t.players.findIndex((p) => p.key === key)
  ensure(seat !== 0, 'seat')
  if (seat > 0) return seat
  ensure(t.phase === 'lobby', 'inProgress')
  ensure(t.players.length < 4, 'full')
  const p = makePlayer(name, key)
  unique(t, p.name)
  t.players.push(p)
  t.version++
  return t.players.length - 1
}
export const hiddenPoints = (p: Player) => p.hand.filter((c) => c.type === 'point').length
export const bonus = (t: Pick<Table, 'army' | 'road'>, i: number) =>
  (t.army === i ? 2 : 0) + (t.road === i ? 2 : 0)

// This allowlist is the entire disclosure boundary. Never send the deck,
// credential keys, other hands or a total that gives away a secret point.
export function view(t: Table, seat: number) {
  ensure(Number.isInteger(seat) && t.players[seat], 'seat')
  return {
    id: t.id,
    version: t.version,
    phase: t.phase,
    seat,
    turn: t.turn,
    turnNumber: t.turnNumber,
    round: t.round,
    dice: t.dice,
    played: t.played,
    lastPlay: t.lastPlay,
    remaining: t.deck.length,
    army: t.army,
    road: t.road,
    hand: t.players[seat].hand,
    players: t.players.map((p, i) => {
      const secret = i === seat || t.phase === 'won' ? hiddenPoints(p) : 0
      return {
        name: p.name,
        board: p.board,
        knights: p.knights,
        count: p.hand.length,
        secret,
        score: p.board + bonus(t, i) + secret,
      }
    }),
  }
}
export type View = ReturnType<typeof view>

export function move(prev: Table, seat: number, m: Move, die = () => random(6) + 1): Table {
  ensure(m && typeof m.type === 'string' && Number.isInteger(seat) && prev.players[seat])
  const t = structuredClone(prev)
  const p = t.players[seat],
    host = seat === 0
  const lobby = t.phase === 'lobby'
  const live = t.phase === 'roll' || t.phase === 'actions'
  t.version++
  switch (m.type) {
    case 'rename': {
      ensure(lobby)
      const name = cleanName(m.name)
      unique(t, name, seat)
      p.name = name
      return t
    }
    case 'remove':
      ensure(host && lobby && Number.isInteger(m.who) && m.who > 0 && t.players[m.who])
      t.players.splice(m.who, 1)
      return t
    case 'start':
      ensure(host && lobby, 'host')
      ensure(t.players.length >= 3 && t.players.length <= 4, 'count')
      ensure(Number.isInteger(m.first) && t.players[m.first], 'seat')
      t.starter = t.turn = m.first
      t.phase = 'roll'
      t.turnNumber = 1
      return t
    case 'scores': {
      ensure(host && live, 'host')
      const { board, road, finish } = m
      ensure(
        Array.isArray(board) &&
          board.length === t.players.length &&
          Array.from(board).every((n) => Number.isInteger(n) && n >= 2 && n <= 13) &&
          (road === null || (Number.isInteger(road) && t.players[road])) &&
          typeof finish === 'boolean',
        'score',
      )
      t.road = road
      t.players.forEach((v, i) => {
        v.board = board[i]
      })
      if (finish) {
        ensure(
          t.players[t.turn].board + bonus(t, t.turn) + hiddenPoints(t.players[t.turn]) >= 10,
          'win',
        )
        t.phase = 'won'
      }
      return t
    }
  }
  ensure(live && t.turn === seat, 'wait')
  switch (m.type) {
    case 'roll':
      ensure(t.phase === 'roll')
      t.dice = [die(), die()]
      t.phase = 'actions'
      break
    case 'buy': {
      ensure(t.phase === 'actions', 'roll')
      const type = t.deck.pop()
      ensure(type, 'empty')
      const entry: HandCard = { type, bought: t.turnNumber, id: 25 - t.deck.length }
      if (type === 'point') {
        // Deal each building once. The identity stays inside the owner's hand.
        const used = new Set(t.players.flatMap((player) => player.hand.map((c) => c.landmark)))
        const free = landmarks.filter((key) => !used.has(key))
        entry.landmark = free[random(free.length)]
      }
      p.hand.push(entry)
      break
    }
    case 'play': {
      ensure(!t.played, 'used')
      const index = p.hand.findIndex((c) => c.id === m.id)
      const card = p.hand[index]
      ensure(card)
      ensure(card.type !== 'point', 'point')
      ensure(card.bought < t.turnNumber, 'new')
      p.hand.splice(index, 1)
      t.played = card.type
      const old = t.army
      if (card.type === 'knight') {
        p.knights++
        if (p.knights >= 3 && (old === null || p.knights > t.players[old].knights)) t.army = seat
      }
      t.lastPlay = { type: card.type, who: seat, version: t.version, gainedArmy: t.army !== old }
      break
    }
    case 'end':
      ensure(t.phase === 'actions', 'roll')
      t.turn = (t.turn + 1) % t.players.length
      if (t.turn === t.starter) t.round++
      t.turnNumber++
      t.played = null
      t.dice = null
      t.phase = 'roll'
      break
    default:
      throw new Error('locked')
  }
  return t
}
