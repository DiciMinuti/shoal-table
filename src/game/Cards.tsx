import type { CSSProperties } from 'react'
import { useText } from '../locale'
import '../styles/cards.css'
import { cards, type Card, type HandCard, type Landmark } from '../table'

const labels = {
  knight: ['Caballero', 'Knight'],
  point: ['Punto de victoria', 'Victory point'],
  plenty: ['Invento', 'Invention'],
  roads: ['Carreteras', 'Road building'],
  monopoly: ['Monopolio', 'Monopoly'],
} as const

export function useCard() {
  const t = useText()
  return (type: Card) => {
    const effect = {
      knight: t(
        'Mueve el ladrón a otro terreno. Si puedes, roba al azar un recurso a un rival con un poblado o ciudad junto a ese terreno.',
        'Move the robber to another tile. If possible, take one random resource from an opponent with a settlement or city next to it.',
      ),
      point: t(
        'Suma un punto de victoria. Solo tú lo verás en el marcador hasta que termine la partida.',
        'Worth one victory point. Only you can see this point on the score sheet until the game ends.',
      ),
      plenty: t(
        'Elige dos recursos disponibles en la reserva. Pueden ser del mismo tipo.',
        'Take two available resources from the supply. They can be the same type.',
      ),
      roads: t(
        'Coloca hasta dos carreteras en el tablero siguiendo las reglas habituales, sin pagar recursos.',
        'Place up to two roads on the board following the usual rules, at no resource cost.',
      ),
      monopoly: t(
        'Anuncia un tipo de recurso. Los demás te entregan todas las fichas que tengan de ese tipo.',
        'Name a resource. Each other player gives you all their tokens of that type.',
      ),
    }
    const [es, en] = labels[type]
    return {
      name: t(es, en),
      effect: effect[type],
    }
  }
}

export function Back() {
  return (
    <span className="back-print" aria-hidden="true">
      <svg viewBox="0 0 110 154" fill="none">
        <path
          d="M7 19Q19 19 19 7H91Q91 19 103 19V135Q91 135 91 147H19Q19 135 7 135Z"
          stroke="#ffd889"
          strokeWidth="1.25"
        />
        <path d="M55 17L59 22L55 27L51 22ZM55 127L59 132L55 137L51 132Z" fill="#ffd889" />
        <g stroke="#ffc365" strokeWidth="1.3">
          {Array.from({ length: 36 }, (_, i) => (
            <path
              key={i}
              d={i % 3 ? 'M55 43V48' : 'M55 37V48'}
              transform={'rotate(' + 10 * i + ' 55 77)'}
            />
          ))}
          <circle cx="55" cy="77" r="26" />
        </g>
        <path
          fill="#ffe490"
          d="M38 81A18 18 0 1 1 72 81Q49 75 38 81ZM32 86Q44 77 80 86Q56 84 32 86ZM40 90H70L55 94Z"
        />
      </svg>
    </span>
  )
}

const buildings: Record<Landmark, [string, string]> = {
  library: ['Biblioteca', 'Library'],
  church: ['Iglesia', 'Church'],
  market: ['Mercado', 'Market'],
  hall: ['Ayuntamiento', 'Town hall'],
  university: ['Universidad', 'University'],
}

export function Printed({ type, landmark = 'library' }: { type: Card; landmark?: Landmark }) {
  const t = useText()
  const detail = useCard()(type)
  const point = type === 'point'
  return (
    <span className={'card-face face-' + type}>
      <span className="card-name">{detail.name}</span>
      <span className="picture">
        <img src={'/art/cards/' + (point ? landmark : type) + '.webp'} alt="" draggable="false" />
      </span>
      <span className="print-text">
        {point && <strong>{t(...buildings[landmark])}</strong>}
        <span>{detail.effect}</span>
      </span>
      {point && <span className="medal" aria-hidden="true" />}
    </span>
  )
}

export function Hand({
  hand,
  turnNumber,
  inspect,
}: {
  hand: HandCard[]
  turnNumber: number
  inspect: (id: number) => void
}) {
  const t = useText(),
    detail = useCard()
  // Identical cards share a stack. The oldest copy is always on top so a
  // purchase never blocks an older copy of the same kind.
  const available = cards.filter((type) => hand.some((c) => c.type === type))
  const groups = available
    .map((type) => hand.filter((c) => c.type === type))
    .sort((a, b) => a[0].id - b[0].id)
  return (
    <section className="hand" aria-label={t('Mis cartas', 'My cards')}>
      {hand.length === 0 ? (
        <div className="no-cards">
          <div aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <p>{t('Aún no tienes cartas', 'You have no cards yet')}</p>
          <small>
            {t(
              'Tras tirar, toca el mazo para comprar una.',
              'After rolling, tap the deck to buy one.',
            )}
          </small>
        </div>
      ) : (
        <div className={'fan fan-' + groups.length}>
          {groups.map((entries, i) => {
            const { id, bought, type } = entries[0],
              offset = i - (groups.length - 1) / 2
            const fresh = bought === turnNumber && type !== 'point'
            return (
              <button
                key={type}
                className="held"
                onClick={() => inspect(id)}
                aria-label={
                  detail(type).name +
                  (entries.length > 1 ? ' ×' + entries.length : '') +
                  (fresh ? t(', nueva', ', new') : '')
                }
                style={
                  {
                    '--turn': offset * (groups.length > 3 ? 4 : 7) + 'deg',
                    '--drop': (offset * offset - ((groups.length - 1) / 2) ** 2 / 2) * 2.65 + '%',
                  } as CSSProperties
                }
              >
                <Printed type={type} landmark={entries[0].landmark} />
                {entries.length > 1 && <span className="copies">×{entries.length}</span>}
                {fresh && entries.length === 1 && (
                  <span className="fresh">{t('Nueva', 'New')}</span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
