import type { Dice } from '../table'
import {
  adjacent,
  archipelago,
  goods,
  homes,
  shuffled,
  stream,
  towns,
  type Good,
  type Island,
} from './map'

export const goal = 15
export const roundLimit = 15
export const tactics = ['wind', 'supplies', 'harvest', 'watch'] as const
export type Tactic = (typeof tactics)[number]
export type BayCard = Tactic | 'star'
export type Stock = Record<Good, number>
export type Crew = {
  ship: number
  cargo: Stock
  hand: BayCard[]
  deliveries: number
}
export const costs = {
  port: ['wood', 'clay', 'wool'],
  light: ['ore', 'ore', 'grain'],
  buy: ['grain', 'wool'],
} as const
export const orders: Good[][] = [
  ['wood', 'wood', 'clay', 'wool'],
  ['grain', 'grain', 'wool', 'ore'],
  ['clay', 'clay', 'ore', 'wood'],
  ['wool', 'wool', 'clay', 'grain'],
  ['ore', 'ore', 'wood', 'grain'],
]
export type Action =
  | ['roll']
  | ['end']
  | ['port']
  | ['buy']
  | ['deliver']
  | ['sail', number]
  | ['light', number]
  | ['storm', number]
  | ['play', 'wind' | 'supplies']
  | ['play', 'harvest', Good]
  | ['play', 'watch', number]
  | ['trade', Good, Good, number] // Give, receive, other seat (-1 for the market).
export type Entry = {
  seat: number
  round: number
  action: Action
  at: number
  gain: Good[][]
  dice: Dice | null
  price: number
}
export type Bay = {
  seed: number
  turn: number
  board: Island[]
  crews: Crew[]
  deck: BayCard[]
  contracts: number[]
  weather: number
  phase: 'roll' | 'storm' | 'act' | 'over'
  dice: Dice | null
  moves: number
  built: boolean
  traded: boolean
  played: boolean
  bought: boolean
  log: Entry[]
}

export const seat = (g: Bay) => g.turn % 4
export const current = (g: Bay) => g.crews[seat(g)]
export const round = (g: Bay) => 1 + Math.floor(g.turn / 4)
export const total = (stock: Stock) => goods.reduce((a, k) => a + stock[k], 0)
export const price = (g: Bay) => (towns.includes(current(g).ship) ? 2 : 3)
export function bundle(list: readonly Good[]): Stock {
  const count = { wood: 0, clay: 0, wool: 0, grain: 0, ore: 0 }
  for (const k of list) count[k]++
  return count
}
export function missing(stock: Stock, cost: readonly Good[]) {
  const available = { ...stock }
  return cost.filter((k) => --available[k] < 0)
}

export function startBay(seed: number): Bay {
  const random = stream(seed)
  const board = archipelago(random)
  const opening = shuffled(['harvest', 'supplies', 'watch', 'supplies'] as const, random)
  const crews = homes.map((ship, i): Crew => ({
    ship,
    cargo: bundle(goods),
    hand: ['wind', opening[i]],
    deliveries: 0,
  }))
  const deck = shuffled<BayCard>(
    [...tactics, ...tactics, ...tactics, ...tactics, 'star', 'star', 'star', 'star'],
    random,
  )
  const contracts = shuffled(
    orders.map((_, i) => i),
    random,
  )
  return {
    seed,
    board,
    crews,
    deck,
    contracts,
    log: [],
    turn: 0,
    weather: -1,
    phase: 'roll',
    dice: null,
    moves: 1,
    built: false,
    played: false,
    traded: false,
    bought: false,
  }
}

export function tally(g: Bay, i: number) {
  const port = g.board.filter((h) => h.owner === i && h.level === 1).length
  const light = g.board.filter((h) => h.owner === i && h.level === 2).length
  const voyages = g.crews[i].deliveries
  const stars = g.crews[i].hand.filter((c) => c === 'star').length
  const visible = port + 3 * (light + voyages)
  return { port, light, voyages, stars, visible, points: visible + stars }
}
export function winners(g: Bay) {
  if (g.phase !== 'over') return []
  const scores = g.crews.map((_, i) => tally(g, i).points)
  const best = Math.max(...scores)
  const leaders = scores.flatMap((p, i) => (p === best ? [i] : []))
  const mostLights = Math.max(...leaders.map((i) => tally(g, i).light))
  return leaders.filter((i) => tally(g, i).light === mostLights)
}
export function lastRound(g: Bay) {
  return round(g) === roundLimit || g.crews.some((_, i) => tally(g, i).points >= goal)
}
export function orderAt(g: Bay, tile: number): Good[] | undefined {
  const dock = towns.indexOf(tile)
  return dock < 0 ? undefined : orders[g.contracts[dock]]
}

// Each rival can post affordable one-for-one offers. They keep enough for
// their next project. An offer doesn't expose a rival's hand or use their turn.
export function accepts(g: Bay, i: number, give: Good, take: Good) {
  if (i === 0 || i === seat(g) || give === take) return false
  const { ship, cargo } = g.crews[i]
  const target = orderAt(g, ship) ?? (g.board[ship].owner === i ? costs.light : costs.port)
  const need = bundle(target)
  return cargo[take] > need[take] && (cargo[give] < need[give] || cargo[take] > cargo[give] + 1)
}

export const same = (a: Action, b: Action) => a.length === b.length && a.every((v, i) => v === b[i])

// All controls and bot choices use the same list. No implicit state changes
// while inspecting cards, opening a sheet, or cancelling an order.
export function actions(g: Bay): Action[] {
  if (g.phase === 'over') return []
  const { cargo, hand, ship } = current(g)
  const targets = g.board.flatMap((h, i) => (h.kind !== 'town' && i !== g.weather ? [i] : []))
  if (g.phase === 'storm') return targets.map((i) => ['storm', i])
  const result: Action[] = []
  if (!g.played) {
    // At most one purchase each turn. The new card is always last until turn end.
    const ready = g.bought ? hand.slice(0, -1) : hand
    if (ready.includes('wind')) result.push(['play', 'wind'])
    if (ready.includes('supplies')) result.push(['play', 'supplies'])
    if (ready.includes('harvest')) for (const k of goods) result.push(['play', 'harvest', k])
    if (ready.includes('watch')) for (const i of targets) result.push(['play', 'watch', i])
  }
  if (g.phase === 'roll') return [['roll'], ...result]
  if (g.moves) for (const i of adjacent[ship]) result.push(['sail', i])
  if (!g.built) {
    const site = g.board[ship]
    if (site.kind !== 'town' && site.owner < 0 && !missing(cargo, costs.port).length)
      result.push(['port'])
    if (!missing(cargo, costs.light).length)
      g.board.forEach((h, i) => {
        if (h.owner === seat(g) && h.level === 1) result.push(['light', i])
      })
    const order = orderAt(g, ship)
    if (order && !missing(cargo, order).length) result.push(['deliver'])
  }
  if (!g.bought && g.deck.length && !missing(cargo, costs.buy).length) result.push(['buy'])
  if (!g.traded) {
    for (const give of goods)
      if (cargo[give])
        for (const take of goods) {
          if (give === take) continue
          if (cargo[give] >= price(g)) result.push(['trade', give, take, -1])
          for (let i = 1; i < 4; i++)
            if (accepts(g, i, give, take)) result.push(['trade', give, take, i])
        }
  }
  result.push(['end'])
  return result
}

// The die stream only depends on the game seed and turn, never on a rerender,
// an animation, or which optional actions were taken before the roll.
function throwDice(g: Bay): Dice {
  const random = stream(g.seed ^ Math.imul(g.turn + 1, 0x9e3779b9))
  return [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)]
}

export function advance(before: Bay, move: Action): Bay {
  const a = actions(before).find((candidate) => same(candidate, move))
  if (!a) throw new RangeError('Illegal bay action')
  const g: Bay = {
    ...before,
    board: before.board.map((h) => ({ ...h })),
    crews: before.crews.map((p) => ({ ...p, cargo: { ...p.cargo }, hand: [...p.hand] })),
    deck: [...before.deck],
    contracts: [...before.contracts],
  }
  const i = seat(g),
    p = current(g)
  const entry: Entry = {
    seat: i,
    round: round(g),
    action: a,
    at: p.ship,
    gain: [[], [], [], []],
    dice: null,
    price: 0,
  }
  const add = (k: Good, owner = i) => {
    g.crews[owner].cargo[k]++
    entry.gain[owner].push(k)
  }
  const pay = (list: readonly Good[]) => {
    for (const k of list) p.cargo[k]--
  }
  const storm = (tile: number) => {
    g.weather = tile
    const kind = g.board[tile].kind
    if (kind !== 'town') add(kind)
  }
  switch (a[0]) {
    case 'roll': {
      g.dice = entry.dice = throwDice(g)
      g.phase = g.dice[0] + g.dice[1] === 7 ? 'storm' : 'act'
      if (g.phase === 'act')
        for (const die of g.dice) {
          g.board.forEach(({ owner, kind, level, pip }, tile) => {
            if (pip !== die || tile === g.weather || kind === 'town') return
            for (let n = 0; n < level; n++) add(kind, owner)
          })
        }
      break
    }
    case 'storm':
      storm(a[1])
      g.phase = 'act'
      break
    case 'sail': {
      g.moves--
      p.ship = a[1]
      const kind = g.board[p.ship].kind
      if (kind !== 'town' && p.ship !== g.weather) add(kind)
      break
    }
    case 'port':
      pay(costs.port)
      g.board[p.ship].owner = i
      g.board[p.ship].level = 1
      g.built = true
      break
    case 'light':
      pay(costs.light)
      g.board[a[1]].level = 2
      g.built = true
      break
    case 'deliver': {
      pay(orderAt(g, p.ship)!)
      const dock = towns.indexOf(p.ship)
      const [old] = g.contracts.splice(dock, 1, g.contracts[2])
      g.contracts.splice(2, 1)
      g.contracts.push(old)
      p.deliveries++
      g.built = true
      break
    }
    case 'trade': {
      const [, give, take, other] = a
      g.traded = true
      entry.price = other === -1 ? price(g) : 1
      p.cargo[give] -= entry.price
      if (other !== -1) {
        g.crews[other].cargo[take]--
        g.crews[other].cargo[give]++
      }
      add(take)
      break
    }
    case 'buy':
      pay(costs.buy)
      p.hand.push(g.deck.pop()!)
      g.bought = true
      break
    case 'play':
      g.played = true
      p.hand.splice(p.hand.indexOf(a[1]), 1)
      if (a[1] === 'wind') g.moves++
      if (a[1] === 'watch') storm(a[2])
      if (a[1] === 'supplies') {
        add('wood')
        add('clay')
      }
      if (a[1] === 'harvest') {
        add(a[2])
        add(a[2])
      }
      break
    case 'end':
      if (i === 3 && lastRound(g)) {
        g.phase = 'over'
      } else {
        g.turn++
        g.dice = null
        g.phase = 'roll'
        g.moves = 1
        g.built = g.played = g.traded = g.bought = false
      }
      break
  }
  g.log = [...before.log, entry]
  return g
}
