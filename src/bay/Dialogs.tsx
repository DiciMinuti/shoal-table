import { useState } from 'react'
import { ArrowRight, BookOpen, Check, Flag, RotateCcw, Trophy } from 'lucide-react'
import { Sheet } from '../components/Panels'
import { LanguageSwitch, useText } from '../locale'
import { bearing, goods, towns, type Good } from './map'
import {
  actions,
  costs,
  goal,
  lastRound,
  missing,
  orderAt,
  price,
  roundLimit,
  same,
  seat,
  tally,
  winners,
  type Action,
  type Bay,
  type BayCard,
} from './engine'
import { tileArt } from './Board'
import { Boat, Cargo, CargoList, Face } from './Tokens'
import { useWords } from './words'

export type Panel =
  | 'guide'
  | 'book'
  | 'score'
  | 'trade'
  | 'works'
  | 'buy'
  | 'again'
  | 'menu'
  | 'winner'
  | { tile: number }
  | { card: BayCard; drawn?: boolean }
type Props = {
  g: Bay
  panel: Panel
  show: (panel: Panel | null) => void
  send: (a: Action) => void
  watch: boolean
  aim: () => void
  restart: () => void
  back: () => void
}
type Trade = Extract<Action, ['trade', Good, Good, number]>
function TradeList({ g, send }: { g: Bay; send: Props['send'] }) {
  const t = useText(),
    { who, item } = useWords()
  const available = actions(g).filter((a): a is Trade => a[0] === 'trade')
  const [want, choose] = useState(available[0]?.[2])
  const [give, pick] = useState(available[0]?.[1])
  const offers = available.filter((a) => a[2] === want && a[1] === give)
  if (!available.length)
    return (
      <p>
        {t(
          'Ahora mismo no hay ofertas. Para cambiar con la reserva necesitas ',
          'There are no offers right now. To trade with the supply you need ',
        ) +
          price(g) +
          t(' unidades del mismo recurso.', ' of one resource.')}
      </p>
    )
  return (
    <>
      <p>
        {t(
          'Elige qué necesitas y qué das a cambio. Puedes aceptar un trato por turno.',
          'Pick what you need and what to give in exchange. Accept one offer per turn.',
        )}
      </p>
      <h3>{t('Quiero', 'I need')}</h3>
      <div className="trade-picks">
        {goods.map((k) => (
          <button
            key={k}
            aria-pressed={want === k}
            disabled={!available.some((a) => a[2] === k)}
            onClick={() => {
              choose(k)
              if (!available.some((a) => a[1] === give && a[2] === k))
                pick(available.find((a) => a[2] === k)![1])
            }}
          >
            <Cargo kind={k} />
            {item(k)}
          </button>
        ))}
      </div>
      <h3>{t('Ofrezco', 'I offer')}</h3>
      <div className="trade-picks">
        {goods.map((k) => (
          <button
            key={k}
            aria-label={item(k)}
            aria-pressed={give === k}
            disabled={!available.some((a) => a[1] === k && a[2] === want)}
            onClick={() => pick(k)}
          >
            <Cargo kind={k} />
            {item(k)}
            <b>×{g.crews[0].cargo[k]}</b>
          </button>
        ))}
      </div>
      <div className="bay-offers">
        {offers.map((a) => {
          const partner = a[3] === -1 ? t('Reserva', 'Supply') : who(a[3])
          const n = a[3] === -1 ? price(g) : 1
          return (
            <button
              className="btn"
              key={a.join()}
              onClick={() => send(a)}
              aria-label={
                partner +
                ' · ' +
                t('Dar ', 'Give ') +
                n +
                ' ' +
                item(give) +
                t(' por ', ' for ') +
                item(want)
              }
            >
              <span>{partner}</span>
              <CargoList list={Array<Good>(n).fill(give)} />
              <ArrowRight />
              <CargoList list={[want]} />
            </button>
          )
        })}
      </div>
    </>
  )
}

function Guide() {
  const t = useText()
  return (
    <div className="bay-guide">
      <p>
        {t(
          'Bahía de faros es un juego original de práctica para un jugador y tres bots. Cada uno empieza con un barco, un puerto y dos cartas.',
          'Beacon Bay is an original practice game for one player and three bots. Each starts with a ship, a port and two cards.',
        )}
      </p>
      <h3>{t('Cómo ganar', 'How to win')}</h3>
      <p>
        {t(
          'Al llegar a ' +
            goal +
            ' puntos, terminad la ronda. La ronda ' +
            roundLimit +
            ' siempre es la última. Gana quien más puntos tenga. En caso de empate, quien tenga más faros. Si sigue el empate, se comparte la victoria.',
          'Finish the round when anyone reaches ' +
            goal +
            ' points, or after round ' +
            roundLimit +
            '. Most points wins. More beacons break a tie. If still tied, share the win.',
        )}
      </p>
      <h3>{t('1. Tira los dos dados', '1. Roll both dice')}</h3>
      <p>
        {t(
          'Cada dado activa por separado todas las islas de su número. Sus puertos producen un recurso para sus dueños y los faros, dos. Los dobles producen dos veces.',
          'Each die activates all islands with its number. Ports produce one resource for their owners, beacons two. Doubles pay twice.',
        )}
      </p>
      <p>
        {t(
          'Si suman 7, nadie produce. Mueve la tormenta a otra isla y rescata un recurso de allí. Hasta que se mueva, esa isla deja de producir y de dar carga al visitarla.',
          'On a total of 7, nobody produces. Move the storm to a different island and salvage one resource from it. That island yields nothing on rolls or visits until the storm moves.',
        )}
      </p>
      <h3>{t('2. Navega y comercia', '2. Sail and trade')}</h3>
      <p>
        {t(
          'Toca una isla vecina iluminada para navegar y recoger un recurso de allí, incluso si es de un rival. Puedes navegar una vez por turno. Los barcos pueden compartir isla.',
          'Tap a glowing neighbour to sail and take a resource, even from a rival’s island. Sail once per turn. Ships can share an island.',
        )}
      </p>
      <p>
        {t(
          'Puedes hacer un cambio por turno. Los rivales ofrecen tratos de 1 por 1. La reserva acepta tres recursos iguales por uno de otro tipo, o dos si estás en un mercado.',
          'Trade once per turn. Rivals offer one for one. The supply takes three of one resource for one of another, or two if you are at a market.',
        )}
      </p>
      <h3>{t('3. Construye o entrega', '3. Build or deliver')}</h3>
      <p>
        {t(
          'Una vez por turno, elige una obra o una entrega. Construye un puerto en una isla libre con tu barco (+1), mejora cualquier puerto tuyo a faro (+2) o lleva un encargo a un mercado (+3). Cada entrega renueva el encargo de ese mercado.',
          'Once a turn, build or deliver. Build a port at your ship on an unclaimed island (+1), upgrade any port of yours to a beacon (+2), or fulfil an order at a market (+3). Each delivery replaces the order there.',
        )}
      </p>
      <h3>{t('Cartas y fin de turno', 'Cards and ending your turn')}</h3>
      <p>
        {t(
          'Puedes jugar una carta antes o después de tirar. Las demás acciones son opcionales y van después de tirar, en el orden que prefieras. Toca el mazo para comprar una carta por turno. Se usa a partir del turno siguiente. Prestigio suma en secreto desde que lo compras.',
          'Play one card before or after rolling. Other actions are optional after rolling, in any order. Tap the deck to buy one card per turn, playable from your next turn. Prestige scores secretly as soon as you buy it.',
        )}
      </p>
      <p>
        {t(
          'Toca la bombilla si quieres una pista. Terminar turno da paso a los demás. El libro abre la bitácora y la doble flecha acelera a los bots.',
          'Tap the bulb for a hint. End turn passes play to the next captain. The book opens the log, and the double arrow speeds up the bots.',
        )}
      </p>
    </div>
  )
}

export function Dialogs({ g, panel, show, send, watch, aim, restart, back }: Props) {
  const t = useText(),
    { who, place, card, item, report, orderName } = useWords()
  const me = g.crews[0],
    ship = me.ship,
    done = g.phase === 'over'
  const legal = seat(g) === 0 ? actions(g) : []
  const can = (a: Action) => legal.some((b) => same(a, b))
  const close = () => show(null)
  function order(action: Action, label: string, cost: readonly Good[], reason?: string) {
    const lack = missing(me.cargo, cost)
    return (
      <button
        key={label}
        className="btn bay-order"
        disabled={!!reason || !can(action)}
        onClick={() => send(action)}
      >
        <span>
          {label}
          {reason ? (
            <small>{reason}</small>
          ) : (
            !!lack.length && (
              <small>
                {t('Falta ', 'Missing ') + lack.map((x) => item(x).toLowerCase()).join(' · ')}
              </small>
            )
          )}
        </span>
        <CargoList list={cost} />
      </button>
    )
  }
  const port = () =>
    order(
      ['port'],
      t('Construir puerto', 'Build port') + ' · +1',
      costs.port,
      g.board[ship].kind === 'town' || g.board[ship].owner !== -1
        ? t('Navega a una isla libre.', 'Sail to an unclaimed island.')
        : undefined,
    )
  const light = (i: number) =>
    order(['light', i], t('Faro en ', 'Beacon at ') + bearing(i) + ' · +2', costs.light)
  const deliver = (tile: number) =>
    order(
      ['deliver'],
      orderName(g.contracts[towns.indexOf(tile)]) + ' · +3',
      orderAt(g, tile)!,
      tile !== ship ? t('Navega al mercado ', 'Sail to market ') + bearing(tile) : undefined,
    )
  if (typeof panel === 'object' && 'tile' in panel) {
    const i = panel.tile,
      h = g.board[i],
      market = h.kind === 'town',
      storm = g.phase === 'storm'
    const target: Action = watch ? ['play', 'watch', i] : storm ? ['storm', i] : ['sail', i]
    const at = ship === i
    const blocked = g.weather === i
    const loc =
      h.kind === 'town'
        ? t('Cambio 2 por 1 y entregas de encargos.', 'Two-for-one trade and order deliveries.')
        : item(h.kind) +
          ' · ' +
          t('Dado ', 'Die ') +
          h.pip +
          ' · ' +
          (h.owner < 0
            ? t('Isla libre', 'Unclaimed island')
            : (h.level === 2 ? t('Faro', 'Beacon') : t('Puerto', 'Port')) + ' · ' + who(h.owner))
    return (
      <Sheet title={place(h) + ' · ' + bearing(i)} onClose={close} className="bay-modal">
        <img className="tile-preview" alt="" src={tileArt(g, i)} />
        <p>{loc}</p>
        {blocked && (
          <p>
            {t('La tormenta impide recoger recursos aquí.', 'The storm prevents collections here.')}
          </p>
        )}
        {can(target) && (
          <button className="btn" onClick={() => send(target)}>
            {watch || storm ? t('Mover tormenta', 'Move storm') : t('Navegar', 'Sail')}
            {h.kind !== 'town' && !blocked && (
              <>
                +1 <CargoList list={[h.kind]} />
              </>
            )}
          </button>
        )}
        {(watch || storm) && !can(target) && (
          <p>{t('Elige otra isla con número.', 'Choose another numbered island.')}</p>
        )}
        {!watch && !storm && (
          <>
            {at && <p>{t('Tu barco está aquí.', 'Your ship is here.')}</p>}
            {market && deliver(i)}
            {at && h.owner === -1 && !market && !g.built && g.phase === 'act' && port()}
            {h.owner === 0 && h.level === 1 && !g.built && g.phase === 'act' && light(i)}
            {!can(target) && !at && g.phase === 'act' && seat(g) === 0 && (
              <p>
                {g.moves
                  ? t(
                      'Solo puedes navegar a una isla vecina.',
                      'You can only sail to a neighbouring island.',
                    )
                  : t('Ya has navegado este turno.', 'You have sailed this turn.')}
              </p>
            )}
          </>
        )}
      </Sheet>
    )
  }
  if (typeof panel === 'object') {
    const k = panel.card
    const playable = legal.some((a) => a[0] === 'play' && a[1] === k)
    const hint = panel.drawn ? t('Carta nueva', 'New card') : card(k)
    return (
      <Sheet title={hint} onClose={close} className="bay-modal bay-inspect">
        <Face kind={k} />
        {playable && !panel.drawn ? (
          k === 'harvest' ? (
            <div className="harvest-picks">
              {goods.map((good) => (
                <button
                  key={good}
                  className="btn"
                  onClick={() => send(['play', 'harvest', good])}
                  aria-label={item(good) + ' ×2'}
                >
                  <Cargo kind={good} />
                  ×2
                </button>
              ))}
            </div>
          ) : (
            <button
              className="btn"
              onClick={() => (k === 'watch' ? aim() : send(['play', k as 'wind' | 'supplies']))}
            >
              {k === 'watch' ? t('Elegir isla', 'Choose island') : t('Jugar carta', 'Play card')}
            </button>
          )
        ) : (
          <button className="btn" onClick={close}>
            {k === 'star' || done
              ? t('Entendido', 'Got it')
              : g.phase === 'storm'
                ? t('Mueve la tormenta primero', 'Move the storm first')
                : t('Disponible en tu próximo turno', 'Ready on your next turn')}
          </button>
        )}
      </Sheet>
    )
  }
  const titles = {
    menu: t('Bahía de faros', 'Beacon Bay'),
    guide: t('Cómo jugar en la bahía', 'How to play in the bay'),
    book: t('Bitácora', 'Ship’s log'),
    trade: t('Intercambiar', 'Trade'),
    works: t('Obras y entregas', 'Build and deliver'),
    score: t('Puntuación', 'Scores'),
    winner: t('Fin de la partida', 'Game over'),
    again: t('¿Nueva partida?', 'New game?'),
    buy: t('Comprar carta', 'Buy card'),
  }
  const leaders = winners(g)
  return (
    <Sheet title={titles[panel]} className={'bay-modal bay-' + panel} onClose={close}>
      {panel === 'guide' && <Guide />}
      {panel === 'menu' && (
        <>
          <LanguageSwitch />
          <p>
            {t(
              'Partida individual de práctica con reglas propias y tres rivales automáticos.',
              'A solo practice game with its own rules and three computer opponents.',
            )}
          </p>
          <button className="btn" onClick={() => show('guide')}>
            <BookOpen />
            {t('Cómo jugar', 'How to play')}
          </button>
          <button className="btn" onClick={() => show('score')}>
            <Trophy />
            {titles.score}
          </button>
          <button className="btn" onClick={() => show('again')}>
            <RotateCcw />
            {t('Nueva partida', 'New game')}
          </button>
          <button className="btn" onClick={back}>
            <Flag />
            {t('Salir de la práctica', 'Leave practice')}
          </button>
        </>
      )}
      {panel === 'again' && (
        <>
          <p>
            {t(
              'Se sustituirá la partida de práctica guardada en este navegador. Las mesas con QR seguirán igual.',
              'This replaces the practice game saved in this browser. Your QR tables are unaffected.',
            )}
          </p>
          <button className="btn" onClick={restart}>
            <RotateCcw />
            {t('Empezar de nuevo', 'Start over')}
          </button>
          <button className="btn" onClick={close}>
            {t('Cancelar', 'Cancel')}
          </button>
        </>
      )}
      {panel === 'book' && (
        <div className="bay-journal">
          {!g.log.length && <p>{t('Tira los dados para empezar.', 'Roll the dice to begin.')}</p>}
          {g.log
            .filter((e) => e.action[0] !== 'end')
            .reverse()
            .map((entry, i) => (
              <div key={i}>
                <strong>{entry.round + ' · ' + who(entry.seat)}</strong>
                <span>{report(entry)}</span>
                {!!entry.gain[0].length && entry.action[0] !== 'trade' && (
                  <span className="bay-earned">
                    {t('Recibes', 'You get')}
                    <CargoList list={entry.gain[0]} />
                  </span>
                )}
              </div>
            ))}
        </div>
      )}
      {panel === 'trade' && <TradeList g={g} send={send} />}
      {panel === 'works' && (
        <>
          <p>
            {g.built
              ? t(
                  'Ya has hecho una obra o entrega este turno.',
                  'You already built or delivered this turn.',
                )
              : g.phase !== 'act'
                ? t(
                    'Después de tirar puedes construir o hacer una entrega.',
                    'After rolling, build or deliver.',
                  )
                : t(
                    'Una obra o entrega por turno. Los faros producen el doble.',
                    'One build or delivery per turn. Beacons produce double.',
                  )}
          </p>
          {port()}
          {g.board.map((h, i) => (h.level === 1 && h.owner === 0 ? light(i) : null))}
          {!g.board.some((h) => h.level === 1 && h.owner === 0) &&
            order(
              ['light', ship],
              t('Construir faro', 'Build beacon') + ' · +2',
              costs.light,
              t('Necesitas un puerto.', 'Requires a port.'),
            )}
          <h3>{t('Encargos', 'Orders')}</h3>
          {towns.map(deliver)}
        </>
      )}
      {panel === 'buy' && (
        <>
          <p>
            {!g.deck.length
              ? t('Mazo agotado.', 'Deck empty.')
              : g.bought
                ? t('Ya has comprado una carta este turno.', 'You already bought a card this turn.')
                : g.phase !== 'act'
                  ? t(
                      'Primero tira los dados y resuelve la tirada.',
                      'Roll the dice and resolve the roll first.',
                    )
                  : t(
                      'Recibirás una carta al azar. Podrás jugarla en tu próximo turno.',
                      'Draw a random card to use from your next turn.',
                    )}
          </p>
          {order(['buy'], t('Comprar carta', 'Buy card'), costs.buy)}
        </>
      )}
      {(panel === 'score' || panel === 'winner') && (
        <>
          {done ? (
            <div className="bay-award">
              <Trophy />
              {leaders.length > 1
                ? t('Victoria compartida', 'Shared win') + ' · ' + leaders.map(who).join(', ')
                : leaders[0] === 0
                  ? t('¡Has ganado!', 'You win!')
                  : t('Gana ', 'Winner · ') + who(leaders[0])}
            </div>
          ) : (
            <p>
              {lastRound(g)
                ? t('Es la última ronda.', 'This is the last round.')
                : t(
                    'Al llegar a 15 puntos se completa la ronda.',
                    'Finish the round when someone reaches 15 points.',
                  )}
            </p>
          )}
          <div className="bay-ranking">
            {g.crews.map((_, i) => {
              const score = tally(g, i),
                visible = i === 0 || done
              return (
                <div key={i}>
                  <Boat i={i} />
                  <div>
                    <b>{who(i)}</b>
                    <small>
                      {t('Cartas', 'Cards') +
                        ' ' +
                        g.crews[i].hand.length +
                        ' · ' +
                        t('Puertos', 'Ports') +
                        ' ' +
                        score.port +
                        ' · ' +
                        t('Faros', 'Beacons') +
                        ' ' +
                        score.light +
                        ' · ' +
                        t('Entregas', 'Deliveries') +
                        ' ' +
                        score.voyages}
                    </small>
                    {visible && !!score.stars && (
                      <small>{t('Prestigio', 'Prestige') + ' +' + score.stars}</small>
                    )}
                  </div>
                  <strong>{visible ? score.points : score.visible}</strong>
                </div>
              )
            })}
          </div>
          <p>
            {t(
              'Cada puerto vale 1 punto. Cada faro o entrega vale 3. En caso de empate gana quien tenga más faros.',
              'Ports are worth 1 point. Beacons and orders are worth 3 each. More beacons break ties.',
            )}
          </p>
          {done ? (
            <>
              <button className="btn" onClick={restart}>
                <RotateCcw />
                {t('Jugar otra vez', 'Play again')}
              </button>
              <button className="btn" onClick={back}>
                {t('Volver a la guía', 'Back to guide')}
              </button>
            </>
          ) : (
            <button className="btn" onClick={close}>
              <Check />
              {t('Continuar', 'Continue')}
            </button>
          )}
        </>
      )}
    </Sheet>
  )
}
