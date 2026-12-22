import { useEffect, useState } from 'react'
import { create, join, move, newKey, view, type Move, type Card } from '../table'
import { Tabletop } from './Game'
import { suggestName } from './rooms'
import { useLocale } from '../locale'

// An offline, isolated example for the guide. It never writes a room or
// touches a live deck. The very first throw demonstrates the robber.
function example(name: string) {
  const t = create(name, newKey())
  for (const visitor of ['Ana', 'Leo', 'Cris']
    .filter((n) => n.toLowerCase() !== name.toLowerCase())
    .slice(0, 2))
    join(t, visitor, newKey())
  const game = move(t, 0, { type: 'start', first: 0 })
  game.turnNumber = 16
  game.round = 6
  function take(card: Card, seat?: number) {
    game.deck.splice(game.deck.indexOf(card), 1)
    if (seat !== undefined)
      game.players[seat].hand.push({
        id: 25 - game.deck.length,
        type: card,
        bought: 1,
        ...(card === 'point' ? { landmark: 'library' as const } : {}),
      })
  }
  take('knight')
  take('knight')
  game.players[0].knights = 2
  game.players[0].board = 5
  game.players[1].board = 4
  game.players[2].board = 3
  take('knight', 0)
  take('point', 0)
  take('plenty', 0)
  take('roads', 1)
  take('knight', 1)
  take('monopoly', 2)
  return game
}
export default function Practice({ back }: { back: () => void }) {
  const { lang } = useLocale()
  const [game, setGame] = useState(() => example(suggestName(lang)))
  const [error, setError] = useState('')
  function send(m: Move) {
    let dice = 4
    try {
      setGame(move(game, 0, m, game.round === 6 ? () => dice-- : undefined))
      setError('')
    } catch (e) {
      if (e instanceof Error) setError(e.message)
    }
  }
  useEffect(() => {
    if (!game.turn || game.phase === 'won') return
    const timer = setTimeout(
      () => {
        const pair = game.turn === 1 ? [4, 5] : [2, 4]
        setGame(
          move(game, game.turn, game.dice ? { type: 'end' } : { type: 'roll' }, () =>
            pair.shift()!,
          ),
        )
      },
      game.dice ? 1800 : 625,
    )
    return () => clearTimeout(timer)
  }, [game])
  const v = view(game, 0)
  return (
    <Tabletop
      key={v.id}
      state={{
        status: 'ready',
        v,
        pending: false,
        error,
        online: [true, true, true],
        volatile: false,
      }}
      v={v}
      back={back}
      send={send}
      again={() => setGame(example(game.players[0].name))}
    />
  )
}
