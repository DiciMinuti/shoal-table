import { useEffect, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  Ellipsis,
  FastForward,
  Hammer,
  BookOpen,
  Layers,
  X,
  Trophy,
  Lightbulb,
} from 'lucide-react'
import { useText } from '../locale'
import { Back } from '../game/Cards'
import { Dice, ROLL_MS } from '../game/Dice'
import { Board } from './Board'
import { Boat, Cargo, Face, CargoList } from './Tokens'
import { Dialogs, type Panel } from './Dialogs'
import { useWords } from './words'
import { actions, advance, goal, same, seat, tally, type Action, type Bay } from './engine'
import { bearing, goods } from './map'
import { decide } from './bot'
import { encode, loadGame, newGame, slot } from './save'
import '../styles/table.css'
import './bay.css'

function Hand({ g, show, locked }: { g: Bay; show: (panel: Panel) => void; locked: boolean }) {
  const t = useText(),
    { card } = useWords()
  const h = g.crews[0].hand
  const stack = Array.from(new Set(h))
  return (
    <section className="bay-hand" aria-label={t('Mis cartas', 'My cards')}>
      {stack.length === 0 ? (
        <span className="empty-hand">
          {t('Toca el mazo para comprar una carta.', 'Tap the deck to buy a card.')}
        </span>
      ) : (
        <div className={'bay-fan count-' + stack.length}>
          {stack.map((k, i) => {
            const count = h.filter((c) => c === k).length
            const fresh = seat(g) === 0 && g.bought && count === 1 && k === h.at(-1) && k !== 'star'
            const d = i - (stack.length - 1) / 2
            return (
              <button
                key={k}
                className="bay-held"
                onClick={() => show({ card: k })}
                aria-label={
                  card(k) + (count > 1 ? ' ×' + count : '') + (fresh ? t(', nueva', ', new') : '')
                }
                disabled={locked}
                style={
                  {
                    '--angle': d * (stack.length <= 3 ? 9 : 6) + 'deg',
                    '--drop': d * d * 3 + '%',
                  } as CSSProperties
                }
              >
                <Face kind={k} />
                {(count > 1 || fresh) && <b>{fresh ? t('Nueva', 'New') : '×' + count}</b>}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

function useAdvice(g: Bay, watch: boolean, a: Action | null) {
  const t = useText(),
    { who, item, card } = useWords()
  if (g.phase === 'over')
    return t('Consulta el resultado o empieza otra partida.', 'See the results or play again.')
  if (seat(g) !== 0)
    return t('Tus rivales juegan por turnos.', 'The other captains are taking their turns.')
  if (watch) return t('Elige una isla para tu vigía.', 'Choose an island for your lookout.')
  if (!a) return ''
  switch (a[0]) {
    case 'roll':
      return t(
        'Toca los dados. Cada uno activa un número.',
        'Tap the dice. Each one activates a number.',
      )
    case 'storm':
      return t('Prueba a mover la tormenta a ', 'Try moving the storm to ') + bearing(a[1]) + '.'
    case 'sail':
      return (
        t('Toca la isla marcada para navegar a ', 'Tap the marked island to sail to ') +
        bearing(a[1]) +
        '.'
      )
    case 'trade':
      return (
        t('Cambia ', 'Trade ') +
        item(a[1]).toLowerCase() +
        t(' por ', ' for ') +
        item(a[2]).toLowerCase() +
        (a[3] === -1 ? '' : t(' con ', ' with ') + who(a[3])) +
        '.'
      )
    case 'light':
      return (
        t('Mejora tu puerto en ', 'Upgrade your port at ') +
        bearing(a[1]) +
        t(' desde Obras.', ' from Build.')
      )
    case 'port':
      return t('Construye un puerto donde está tu barco.', 'Build a port where your ship is.')
    case 'deliver':
      return t('Abre Obras y entrega el encargo.', 'Select Build and deliver your order.')
    case 'buy':
      return t('Toca el mazo para comprar una carta.', 'Tap the deck to buy a card.')
    case 'play':
      return (
        t('Juega ', 'Play ') +
        card(a[1]) +
        (a[1] === 'harvest' ? ' · ' + item(a[2]) : a[1] === 'watch' ? ' · ' + bearing(a[2]) : '') +
        '.'
      )
    case 'end':
      return t('Guarda tu carga y termina el turno.', 'Keep your cargo and end your turn.')
  }
}

export default function Voyage({ back }: { back: () => void }) {
  const t = useText(),
    { who, item, report } = useWords()
  const [g, setGame] = useState(loadGame)
  const [panel, show] = useState<Panel | null>(() => (g.phase === 'over' ? 'winner' : null))
  const [roll, setRoll] = useState<Bay | null>(null)
  const [watch, setWatch] = useState(false)
  const [fast, setFast] = useState(false)
  const [hint, setHint] = useState(false)
  const [volatile, warn] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const whoPlays = seat(g),
    me = g.crews[0],
    done = g.phase === 'over',
    mine = !done && whoPlays === 0
  const legal = mine ? actions(g) : []
  const can = (a: Action) => legal.some((option) => same(option, a))
  const acting = mine && g.phase === 'act' && !roll && !watch
  const projectReady = legal.some((a) => ['port', 'light', 'deliver'].includes(a[0]))
  const mayTrade = legal.some((a) => a[0] === 'trade')
  const last = g.log.at(-1)
  const suggestion = hint && mine && !watch ? decide(g) : null
  const advice = useAdvice(g, watch, suggestion)
  const mark =
    suggestion?.[0] === 'sail' || suggestion?.[0] === 'storm' || suggestion?.[0] === 'light'
      ? suggestion[1]
      : suggestion?.[0] === 'play' && suggestion[1] === 'watch'
        ? suggestion[2]
        : undefined
  const titles = t('Bahía de faros', 'Beacon Bay')
  const playingFast = fast && !mine
  useEffect(() => {
    const change = () => setHidden(document.hidden)
    const pref = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setStill(pref.matches)
    pref.addEventListener('change', update)
    document.addEventListener('visibilitychange', change)
    return () => {
      pref.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', change)
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(slot, encode(g))
    } catch {
      warn(true)
    }
  }, [g])
  function finish(next: Bay) {
    setGame(next)
    setRoll(null)
    setWatch(false)
    setHint(false)
    const last = next.log.at(-1)
    if (next.phase === 'over') show('winner')
    else if (last?.action[0] === 'buy' && last.seat === 0)
      show({ card: next.crews[0].hand.at(-1)!, drawn: true })
    else show(null)
  }
  function send(move: Action) {
    if (roll || done) return
    const next = advance(g, move)
    if (move[0] === 'roll' && !still && !playingFast) {
      setRoll(next)
      setHint(false)
    } else finish(next)
  }
  useEffect(() => {
    if (!roll) return
    const timer = window.setTimeout(() => finish(roll), ROLL_MS)
    return () => window.clearTimeout(timer)
  }, [roll])
  useEffect(() => {
    if (panel || hidden || mine || done || roll) return
    const timer = window.setTimeout(
      () => send(decide(g)),
      fast ? 105 : g.phase === 'roll' ? 535 : 620,
    )
    return () => window.clearTimeout(timer)
  }, [g, panel, fast, mine, done, roll, hidden, still])
  function restart() {
    const fresh = newGame()
    finish(fresh)
  }
  const hoverInfo = watch
    ? t('Elige una isla para el vigía.', 'Pick a target for your lookout.')
    : g.phase === 'storm'
      ? t('Mueve la tormenta a una isla con número.', 'Move the storm to a numbered island.')
      : g.phase === 'roll'
        ? t('Tira los dados o juega una carta.', 'Roll the dice or play a card.')
        : g.moves
          ? t('Toca una isla iluminada para navegar.', 'Tap a glowing island to sail.')
          : projectReady
            ? t('Abre Obras para construir o entregar.', 'Open Build to build or deliver.')
            : can(['buy'])
              ? t('Puedes comprar una carta o terminar.', 'Buy a card or end your turn.')
              : mayTrade
                ? t('Puedes cambiar recursos o terminar.', 'Trade cargo or end your turn.')
                : t('Puedes terminar tu turno.', 'You can end your turn.')
  const message = done
    ? t('Fin de la partida', 'Game over')
    : roll
      ? t('Rodando…', 'Rolling…')
      : !mine
        ? g.phase === 'roll'
          ? t('Preparando los dados…', 'Getting ready to roll…')
          : last
            ? report(last)
            : ''
        : hint
          ? advice
          : hoverInfo
  const crewName = done
    ? titles
    : mine
      ? t('Tu turno', 'Your turn')
      : t('Turno de ', 'Turn · ') + who(whoPlays)
  const scoreWord = t('Puntuación', 'Scores')
  const speedLabel = t('Acelerar bots', 'Speed up bots')
  const recent =
    last?.action[0] === 'end'
      ? g.log
          .slice()
          .reverse()
          .find((e) => e.action[0] !== 'end')
      : last
  return (
    <main className="bay" aria-label={titles}>
      <section className="chart">
        <header className="bay-head">
          <button className="bay-icon" onClick={back} aria-label={t('Volver', 'Back')}>
            <ArrowLeft />
          </button>
          <div className="captains">
            {g.crews.map((crew, i) => {
              const rank = tally(g, i),
                points = i === 0 || done ? rank.points : rank.visible
              return (
                <button
                  key={i}
                  disabled={!!roll}
                  className={'captain fleet-' + i}
                  aria-current={i === whoPlays && !done ? 'true' : undefined}
                  aria-label={scoreWord + ' · ' + who(i) + ' · ' + points}
                  onClick={() => show('score')}
                >
                  <Boat i={i} />
                  <span>
                    <b>{who(i)}</b>
                    <small>
                      <Layers />
                      {crew.hand.length}
                    </small>
                  </span>
                  <strong>{points}</strong>
                </button>
              )
            })}
          </div>
          <button
            className="bay-icon"
            disabled={!!roll}
            aria-label={t('Menú de partida', 'Game menu')}
            onClick={() => show('menu')}
          >
            <Ellipsis />
          </button>
        </header>
        <Board
          game={g}
          target={mark}
          legal={legal}
          busy={!!roll}
          watch={watch}
          help={() => show('guide')}
          inspect={(tile) => show({ tile })}
        />
        <footer className="bay-status">
          <button
            className="bay-record"
            disabled={!!roll}
            onClick={() => show('book')}
            aria-label={t('Bitácora', 'Ship’s log')}
          >
            <BookOpen />
            <span>
              {recent ? (
                <>
                  {who(recent.seat)} · {report(recent)}
                  {recent.gain[0].length > 0 && recent.action[0] !== 'trade' && (
                    <small>
                      +<CargoList list={recent.gain[0]} />
                    </small>
                  )}
                </>
              ) : (
                <>
                  {titles} · {t('Reglas propias', 'Original rules')}
                </>
              )}
            </span>
          </button>
          <button
            className="bay-icon"
            aria-label={speedLabel}
            aria-pressed={fast}
            onClick={() => setFast(!fast)}
            title={speedLabel}
          >
            <FastForward />
            {fast && <small>×6</small>}
          </button>
        </footer>
      </section>
      <section className="playmat" aria-label={t('Mi mesa', 'My table')}>
        <div className="bay-turn" aria-live="polite">
          <h1 key={crewName}>{crewName}</h1>
          <p>{message}</p>
          {watch && (
            <button
              className="bay-icon hint"
              onClick={() => setWatch(false)}
              aria-label={t('Cancelar', 'Cancel')}
            >
              <X />
            </button>
          )}
          <span className="bay-target">
            <Trophy />
            {goal}
          </span>
        </div>
        <div className="bay-tools">
          <Dice
            pair={roll?.dice ?? g.dice}
            rolling={!!roll}
            faces
            canRoll={can(['roll']) && !roll && !watch}
            roll={() => send(['roll'])}
          />
          <button
            className="bay-deck"
            onClick={() => show('buy')}
            disabled={!!roll || !mine || watch}
            aria-label={t('Comprar carta', 'Buy card') + ' · ' + g.deck.length}
          >
            <span className="stack-visual">
              <Back />
              <b>{g.deck.length}</b>
            </span>
            <span className="tool-label">{t('Mazo', 'Deck')}</span>
          </button>
        </div>
        <Hand g={g} locked={!!roll || watch} show={show} />
        <div className="bay-hold" aria-label={t('Mis recursos', 'My cargo')}>
          {goods.map((k) => (
            <div key={k} title={item(k)} aria-label={item(k) + ' ' + me.cargo[k]}>
              <Cargo kind={k} />
              <b key={me.cargo[k]}>{me.cargo[k]}</b>
              <span>{item(k)}</span>
            </div>
          ))}
        </div>
        <div className="bay-buttons">
          <div>
            <button
              onClick={() => show('works')}
              disabled={!mine || !!roll || watch || g.phase === 'storm'}
            >
              <Hammer />
              {t('Obras', 'Build')}
              {acting && projectReady && <i />}
            </button>
            <button onClick={() => show('trade')} disabled={!acting || g.traded}>
              <ArrowLeftRight />
              {t('Cambiar', 'Trade')}
              {acting && mayTrade && <i />}
            </button>
            <button
              aria-pressed={hint}
              aria-label={t('Pista', 'Hint')}
              title={t('Pista', 'Hint')}
              disabled={!mine || !!roll || watch}
              onClick={() => setHint(!hint)}
            >
              <Lightbulb />
            </button>
          </div>
          {done ? (
            <button onClick={() => show('winner')}>
              <Trophy />
              {t('Ver resultado', 'See results')}
            </button>
          ) : (
            <button disabled={!acting} onClick={() => send(['end'])}>
              {mine
                ? t('Terminar turno', 'End turn')
                : t('Jugando', 'Playing') + ' · ' + who(whoPlays)}{' '}
              <ChevronRight />
            </button>
          )}
        </div>
        {volatile && (
          <small className="bay-warning" role="alert">
            {t(
              'No se puede guardar. Mantén abierta la pestaña.',
              'Cannot save. Keep this tab open.',
            )}
          </small>
        )}
      </section>
      {panel && (
        <Dialogs
          key={typeof panel === 'string' ? panel : 'detail'}
          g={g}
          panel={panel}
          show={show}
          send={send}
          watch={watch}
          aim={() => {
            setWatch(true)
            show(null)
            setHint(false)
          }}
          restart={restart}
          back={back}
        />
      )}
    </main>
  )
}
