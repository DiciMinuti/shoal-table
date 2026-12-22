import type { CSSProperties } from 'react'
import { Anchor, CloudLightning, Compass, CircleHelp } from 'lucide-react'
import { useText } from '../locale'
import { bearing, sites } from './map'
import { lastRound, round, seat, type Action, type Bay } from './engine'
import { Boat, Outpost } from './Tokens'
import { useWords } from './words'

export function tileArt(g: Bay, i: number) {
  const kind = g.board[i].kind
  const alt = kind === 'town' ? 0 : g.board.slice(0, i).filter((h) => h.kind === kind).length % 2
  return '/art/bay/' + kind + alt + '.webp'
}

const pos = (i: number, dx = 0, dy = 0): CSSProperties => ({
  left: (210 + sites[i].x * 166 + dx) / 20.8 + '%',
  top: (202 + sites[i].y * 249 + dy) / 14 + '%',
})

type Props = {
  game: Bay
  target?: number
  legal: Action[]
  watch: boolean
  busy: boolean
  inspect: (i: number) => void
  help: () => void
}
export function Board({ game: g, target, legal, watch, busy, inspect, help }: Props) {
  const { place, who, item } = useWords()
  const t = useText()
  const choosing = g.phase === 'storm' || watch
  const player = seat(g)
  const options = legal.flatMap((a) =>
    watch
      ? a[0] === 'play' && a[1] === 'watch'
        ? [a[2]]
        : []
      : a[0] === 'sail' || a[0] === 'storm'
        ? [a[1]]
        : [],
  )
  const last = g.log.at(-1)
  return (
    <section
      className={'water' + (choosing ? ' choosing' : '')}
      aria-label={t('Mapa de la bahía', 'Bay chart')}
    >
      {g.phase === 'storm' && <div className="squall" aria-hidden="true" />}
      <div className="bay-map">
        <div className="bay-round">
          {lastRound(g) ? t('Última ronda', 'Final round') : t('Ronda ', 'Round ') + round(g)}
        </div>
        <button
          className="chart-help"
          disabled={busy}
          aria-label={t('Reglas de la práctica', 'Practice rules')}
          onClick={help}
        >
          <CircleHelp />
        </button>
        <Compass className="bay-rose" aria-hidden="true" strokeWidth={0.65} />
        <svg
          className="chart-waves"
          aria-hidden="true"
          viewBox="0 0 2080 1400"
          fill="none"
          stroke="#fff4bf"
          strokeLinecap="round"
          strokeWidth={5}
        >
          {[
            [100, 238],
            [1760, 165],
            [172, 1109],
            [220, 1307],
          ].map(([x, y]) => (
            <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
              <path d="M0 0q20-9 37 0t36 0t35 0m-85 20q15-9 27-1t27 0" />
            </g>
          ))}
        </svg>
        {g.board.map((h, i) => {
          const actionable = player === 0 && options.includes(i) && !busy
          const hit =
            last?.action[0] === 'roll' &&
            g.phase === 'act' &&
            h.level > 0 &&
            g.dice?.includes(h.pip) &&
            g.weather !== i
          const storm = g.weather === i
          const owned = h.owner >= 0
          const title = [
            bearing(i),
            place(h),
            h.kind === 'town' ? '2:1' : item(h.kind) + ' ' + h.pip,
            ...(owned
              ? [who(h.owner), h.level === 1 ? t('Puerto', 'Port') : t('Faro', 'Beacon')]
              : []),
            ...g.crews.flatMap((p, j) =>
              p.ship === i ? [t('Barco', 'Ship') + ' · ' + who(j)] : [],
            ),
            storm ? t('Tormenta', 'Storm') : '',
            actionable ? (choosing ? t('Mover tormenta', 'Move storm') : t('Navegar', 'Sail')) : '',
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <div
              key={i}
              style={pos(i)}
              className={
                'isle' +
                (actionable ? ' available' : '') +
                (hit ? ' harvesting' : '') +
                (storm ? ' blocked' : '') +
                (owned ? ' owned' : '') +
                (target === i ? ' recommended' : '')
              }
            >
              <button
                type="button"
                className="isle-button"
                aria-label={title}
                title={title}
                disabled={busy}
                onClick={() => inspect(i)}
              >
                <img className="landform" src={tileArt(g, i)} draggable="false" alt="" />
                <span className={'pip' + (h.kind === 'town' ? ' dock' : '')} aria-hidden="true">
                  {h.kind === 'town' ? (
                    <>
                      <Anchor />
                      2:1
                    </>
                  ) : (
                    h.pip
                  )}
                </span>
                {owned && <Outpost i={h.owner} light={h.level === 2} />}
                {storm && <CloudLightning className="weather" fill="#435372" aria-hidden="true" />}
              </button>
              {target === i && (
                <span className="map-pin" aria-hidden="true">
                  {bearing(i)}
                </span>
              )}
            </div>
          )
        })}
        {g.crews.map((p, i) => {
          const here = g.crews.flatMap((q, j) => (q.ship === p.ship ? [j] : []))
          const offset = here.indexOf(i) - (here.length - 1) / 2
          return (
            <div
              key={i}
              className={
                'vessel' + (i === player ? ' underway' : '') + (here.length > 1 ? ' together' : '')
              }
              style={pos(
                p.ship,
                here.length === 1 ? -92 : offset * 78,
                here.length === 1 ? 73 : 116,
              )}
            >
              <Boat i={i} />
            </div>
          )
        })}
      </div>
    </section>
  )
}
