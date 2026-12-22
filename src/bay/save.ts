import { advance, startBay, type Bay } from './engine'

// Store the seed and accepted moves, not a mutable snapshot. Bad or obsolete
// data cannot grant extra resources. A full game has at most 60 × 9 actions.
export const slot = 'cc.bay.v1'
export function restore(raw: string): Bay | null {
  try {
    const { seed, moves } = JSON.parse(raw)
    if (
      !Number.isInteger(seed) ||
      seed < 0 ||
      seed > 0xffffffff ||
      !Array.isArray(moves) ||
      moves.length > 540
    )
      return null
    let game = startBay(seed)
    for (const move of moves) {
      if (!Array.isArray(move)) return null
      game = advance(game, move as Parameters<typeof advance>[1])
    }
    return game
  } catch {
    return null
  }
}
export function encode(game: Bay) {
  return JSON.stringify({ seed: game.seed, moves: game.log.map((entry) => entry.action) })
}
export function newGame() {
  return startBay(crypto.getRandomValues(new Uint32Array(1))[0])
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(slot)
    if (raw) return restore(raw) ?? newGame()
  } catch {
    /* playing in memory is fine */
  }
  return newGame()
}
