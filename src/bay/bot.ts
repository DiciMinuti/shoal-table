import {
  actions,
  advance,
  costs,
  current,
  goal,
  missing,
  orderAt,
  seat,
  tally,
  total,
  type Action,
  type Bay,
  type Stock,
} from './engine'
import { distance, goods, towns, type Good } from './map'

// The three captains have different tastes. They look at the whole board, but
// never roll in a simulation, draw speculative cards or inspect another hand.
const captains = [
  { port: 4.1, light: 5.2, delivery: 7.6, variety: 1.0, shelter: 0.9 },
  { port: 5.3, light: 5.0, delivery: 6.7, variety: 1.2, shelter: 0.8 },
  { port: 3.3, light: 5.0, delivery: 9.0, variety: 0.7, shelter: 0.6 },
  { port: 3.6, light: 6.1, delivery: 7.4, variety: 0.8, shelter: 1.3 },
]
export function captain(g: Bay) {
  const who = seat(g)
  const { port, light, delivery, variety, shelter } = captains[who]
  const owned = g.board.filter((h) => h.owner === who)
  const score = tally(g, who).points
  const race = Math.min(1, score / goal)
  const scarcity = (cargo: Stock, good: Good) =>
    (good === 'ore' ? 1.24 : 1) /
    (1 + cargo[good] + 0.5 * owned.filter((h) => h.kind === good).length)
  function project(state: Bay) {
    const { cargo, ship } = current(state)
    let top = -Infinity
    let choice: Action | undefined
    function consider(
      move: Action,
      cost: readonly Good[],
      steps: number,
      points: number,
      value: number,
    ) {
      const lack = missing(cargo, cost).length
      const now = !state.built && !steps && !lack
      const win = score + points >= goal
      const weight = value + (now ? (win ? 200 : 3.5) : win ? 1.9 : 0) - 2.15 * lack - 1.95 * steps
      if (weight > top) {
        top = weight
        choice = now ? move : undefined
      }
    }
    state.board.forEach((h, i) => {
      if (h.owner === who && h.level === 1) {
        consider(
          ['light', i],
          costs.light,
          0,
          2,
          light + race + (h.kind === 'ore' ? 0.85 : 0) - (state.weather === i ? 0.9 : 0),
        )
      } else if (h.kind === 'town') {
        consider(['deliver'], orderAt(state, i)!, distance(ship, i), 3, delivery + 1.3 * race)
      } else if (h.owner < 0) {
        const diverse = owned.some((own) => own.kind === h.kind) ? 0 : variety
        const expand = owned.length < 2 ? 3.4 : owned.length === 2 ? 1.45 : 0
        consider(
          ['port'],
          costs.port,
          distance(ship, i),
          1,
          port + expand + diverse - 1.6 * race - (state.weather === i ? 1 : 0),
        )
      }
    })
    return { top, choice }
  }
  function evaluate(state: Bay) {
    const { cargo, ship } = current(state)
    const stock = goods.reduce((sum, k) => sum + Math.min(2, cargo[k]) * 0.23, 0)
    const near = Math.min(...towns.map((i) => distance(ship, i)))
    return project(state).top + stock + total(cargo) * 0.12 - near * 0.16
  }
  function weather(tile: number) {
    const h = g.board[tile]
    if (h.owner === who) return -10
    const lead = h.owner < 0 ? 0 : tally(g, h.owner).visible / goal
    return (h.level + lead) * shelter + (h.kind === 'town' ? 0 : scarcity(current(g).cargo, h.kind))
  }
  return { project, evaluate, weather }
}

export function decide(g: Bay): Action {
  if (g.phase === 'over') throw new RangeError('The voyage is over')
  if (g.phase === 'roll') return ['roll']
  const choices = actions(g)
  const { project, evaluate, weather } = captain(g)
  const plan = project(g)
  if (plan.choice && g.phase === 'act') return plan.choice

  // Rank one legal, fully observable action at a time. Re-plan after every
  // decision, including one-for-one trades and the extra move from Wind.
  const baseline = evaluate(g)
  let best = -Infinity
  let next: Action = ['end']
  for (const move of choices) {
    let value = 0
    switch (move[0]) {
      case 'storm':
        value = weather(move[1])
        break
      case 'sail':
        value = evaluate(advance(g, move)) - baseline + 1.4
        break
      case 'play':
        if (move[1] === 'wind') {
          if (g.moves || g.built) continue
          const extra = advance(g, move)
          value =
            Math.max(
              ...actions(extra)
                .filter((m) => m[0] === 'sail')
                .map((m) => evaluate(advance(extra, m))),
            ) -
            baseline -
            0.1
        } else {
          value = evaluate(advance(g, move)) - baseline - 0.5
          if (move[1] === 'watch') value += weather(move[2]) * 0.53 - 0.45
          if (g.built) value -= 1.9
        }
        break
      case 'trade':
        value = evaluate(advance(g, move)) - baseline - (g.built ? 1.5 : 0.48)
        break
      case 'port':
      case 'light':
      case 'deliver':
        value = 1.15
        break
      case 'buy': {
        const p = current(g)
        const ready = p.hand.filter((c) => c !== 'star').length
        value =
          ready === 0 || total(p.cargo) > 8 || tally(g, seat(g)).points === goal - 1 ? 0.85 : -0.2
        break
      }
      case 'end':
        value = 0.01
        break
      default:
        continue
    }
    if (value > best) {
      best = value
      next = move
    }
  }
  return next
}
