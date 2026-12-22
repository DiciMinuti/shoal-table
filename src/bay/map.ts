// Coordinates use half a column per unit. The hollow at either side of the
// strait is a trading town. Rotation by 180 degrees preserves the coast.
export const rows = [4, 5, 6, 5, 4]
export const sites = rows.flatMap((length, y) =>
  Array.from({ length }, (_, col) => ({ x: 6 - length + 2 * col, y, col })),
)
export const towns = [10, 13]
export const homes = [20, 0, 3, 23]

export function distance(a: number, b: number) {
  const x = Math.abs(sites[a].x - sites[b].x)
  const y = Math.abs(sites[a].y - sites[b].y)
  return Math.max(y, (x + y) / 2)
}
export const adjacent = sites.map((_, a) =>
  sites.map((_, b) => b).filter((b) => distance(a, b) === 1),
)
export const bearing = (i: number) => 'ABCDE'[sites[i].y] + (sites[i].col + 1)

export const goods = ['wood', 'clay', 'wool', 'grain', 'ore'] as const
export type Good = (typeof goods)[number]
export type Island = { kind: Good | 'town'; pip: number; owner: number; level: number }

// Keep the island's identity independent of the order in which the UI paints it.
export function stream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function shuffled<T>(list: readonly T[], random: () => number) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; --i) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function archipelago(random: () => number): Island[] {
  // A five-colouring keeps adjacent islands different. Every home opens with
  // a choice of three different cargoes. Values 1..6 are equally likely per die.
  const palette = shuffled(goods, random)
  const terrain = [1, 3, 0, 2, 4, 2, 1, 4, 3, 0, -1, 3, 0, -1, 1, 1, 4, 2, 3, 0, 3, 0, 1, 4]
  const islands: Island[] = []
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const [i, value] of terrain.entries()) {
    const owner = homes.indexOf(i)
    const pips = shuffled([1, 2, 3, 4, 5, 6], random).sort((a, b) => counts[a] - counts[b])
    const pip = value < 0 ? 0 : pips.find((p) => adjacent[i].every((n) => islands[n]?.pip !== p))!
    counts[pip]++
    islands.push({ kind: palette[value] ?? 'town', pip, owner, level: owner >= 0 ? 1 : 0 })
  }
  return islands
}
