import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, Ellipsis, X, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { LanguageSwitch, useText } from '../locale'
import { Alert, House, Sheet } from '../components/Panels'
import { Leave } from '../components/Lobby'
import { Invitation } from '../components/Invitation'
import { Dawn } from '../components/Dawn'
import type { Session, Snapshot } from '../session'
import type { Card, View } from '../table'
import { permanent } from './rooms'
import { Back, Printed, Hand, useCard } from './Cards'
import { Scores, Finish, type Send } from './Scores'
import robber from '../art/robber.svg'
import { Dice, ROLL_MS } from './Dice'
import '../styles/table.css'

type GameProps = { session: Session; v: View; state: Snapshot; back: () => void }
type PhaseProps = Omit<GameProps, 'session'> & { session?: Session; send: Send; again?: () => void }
type Modal = 'scores' | 'buy' | 'table' | 'leave' | 'invite' | { id: number; drawn?: boolean }
type Notice = { type: Card | 'thief'; who: number; award?: boolean }

export default function Game(props: GameProps) {
  const { session } = props
  return (
    <Tabletop
      {...props}
      send={session.send}
      again={props.v.seat === 0 && permanent(session.save.code) ? session.rematch : undefined}
    />
  )
}

function People({ v, online, show }: { v: View; online: boolean[]; show: () => void }) {
  const t = useText()
  return (
    <div className={'people seats-' + v.players.length}>
      {v.players.map((p, i) => (
        <button
          key={i}
          className={'person ' + (v.turn === i ? 'current ' : '') + (online[i] ? '' : 'away')}
          onClick={show}
          aria-label={t('Marcador de ', 'Score for ') + p.name}
          aria-current={v.turn === i ? 'true' : undefined}
        >
          <House seat={i} />
          <span className="person-info">
            <b dir="auto">{p.name}</b>
            <span>
              {online[i] ? (
                <>
                  <i className="mini" aria-hidden="true" />
                  {p.count + ' ' + (p.count === 1 ? t('carta', 'card') : t('cartas', 'cards'))}
                </>
              ) : (
                t('Ausente', 'Away')
              )}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}

function Robber({ close, mine }: { close: () => void; mine: boolean }) {
  const t = useText()
  return (
    <div className="thief" role="status">
      <button className="close" onClick={close} aria-label={t('Cerrar aviso', 'Close notice')}>
        <X />
      </button>
      <div className="rays" />
      <div className="sparks" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{ '--angle': i * 137 + 'deg', '--delay': (i % 9) * 77 + 'ms' } as CSSProperties}
          />
        ))}
      </div>
      <img src={robber} className="robber" alt="" />
      <h2>{t('¡Un 7! Llega el ladrón', 'A 7! The robber arrives')}</h2>
      <p>
        {t(
          'Nadie produce. Quien tenga más de 7 recursos devuelve la mitad, redondeando hacia abajo.',
          'No production. Anyone with more than 7 resources returns half, rounded down.',
        )}{' '}
        {mine
          ? t(
              'Mueve el ladrón y roba al azar un recurso a un rival afectado, si puedes.',
              'Move the robber and take a random resource from an affected player if possible.',
            )
          : t(
              'Quien ha tirado mueve el ladrón y roba al azar un recurso a un rival afectado, si puede.',
              'The roller moves the robber and takes a random resource from an affected opponent if possible.',
            )}
      </p>
    </div>
  )
}

function CardPlayed({
  type,
  who,
  award,
  close,
}: {
  type: Card
  who: string
  award?: boolean
  close: () => void
}) {
  const t = useText(),
    detail = useCard()(type)
  return (
    <div className="played" role="status">
      <button className="close" onClick={close} aria-label={t('Cerrar aviso', 'Close notice')}>
        <X />
      </button>
      <Printed type={type} />
      <div>
        <h2>
          {who} · {detail.name}
        </h2>
        <p>{detail.effect}</p>
        {award && <strong>{t('Gran Ejército · +2 puntos', 'Largest Army · +2 VP')}</strong>}
      </div>
    </div>
  )
}

function CardDetail({
  v,
  modal,
  close,
  send,
  disabled,
}: {
  v: View
  modal: { id: number; drawn?: boolean }
  close: () => void
  send: Send
  disabled: boolean
}) {
  const t = useText(),
    card = useCard()
  const [index, setIndex] = useState(0)
  const original = v.hand.find((c) => c.id === modal.id)
  if (!original) return null
  const points = v.hand.filter((c) => c.type === 'point')
  const browse = original.type === 'point' && points.length > 1
  const entry = browse ? points[(points.indexOf(original) + index) % points.length] : original
  const info = card(entry.type)
  const why =
    entry.type === 'point'
      ? 'point'
      : entry.bought === v.turnNumber
        ? 'new'
        : v.seat !== v.turn
          ? 'wait'
          : v.played
            ? 'used'
            : ''
  return (
    <Sheet
      title={info.name}
      onClose={close}
      className={'object-sheet card-inspector ' + (modal.drawn ? 'drawn' : '')}
    >
      <span className="inspect-face" aria-live="polite">
        <Printed type={entry.type} landmark={entry.landmark} />
      </span>
      {browse ? (
        <div className="browse-points">
          <button
            className="btn"
            aria-label={t('Carta anterior', 'Previous card')}
            onClick={() => setIndex((index + points.length - 1) % points.length)}
          >
            <ChevronLeft />
          </button>
          <button className="btn" onClick={close}>
            {t('Volver a mi mano', 'Back to hand')}
          </button>
          <button
            className="btn"
            aria-label={t('Carta siguiente', 'Next card')}
            onClick={() => setIndex((index + 1) % points.length)}
          >
            <ChevronRight />
          </button>
        </div>
      ) : why ? (
        <>
          {why !== 'point' && <Alert code={why} />}
          <button className="btn" onClick={close}>
            {t('Volver a mi mano', 'Back to hand')}
          </button>
        </>
      ) : (
        <button
          className="btn"
          disabled={disabled}
          onClick={() => {
            send({ type: 'play', id: entry.id })
            close()
          }}
        >
          {t('Jugar carta', 'Play card')}
        </button>
      )}
    </Sheet>
  )
}

export function Tabletop({ v, state, session, back, send, again }: PhaseProps) {
  const t = useText()
  const [sheet, setSheet] = useState<Modal>()
  const [notice, setNotice] = useState<Notice>()
  // An incoming roll must already be in motion on its first render. Otherwise
  // a result and the Buy button briefly appear before the animation starts.
  // Restoring an existing turn after a reload shows the settled dice.
  const [shownRoll, setShownRoll] = useState(v.dice ? v.turnNumber : null)
  const total = v.dice ? v.dice[0] + v.dice[1] : 0
  const rolling = !!v.dice && v.phase === 'actions' && shownRoll !== v.turnNumber
  const before = useRef(v)
  const mine = v.turn === v.seat
  const disabled = state.status !== 'ready' || state.pending || rolling
  const canRoll = !disabled && mine && v.phase === 'roll'
  const canBuy = !disabled && mine && v.phase === 'actions' && v.remaining > 0
  const active = v.players[v.turn].name
  const close = () => {
    setSheet(undefined)
    session?.clearError()
  }
  const open = (m: Modal) => {
    setNotice(undefined)
    setSheet(m)
  }
  const dismiss = () => setNotice(undefined)

  useEffect(() => {
    if (!notice) return
    const i = setTimeout(() => setNotice(undefined), notice.type === 'thief' ? 8800 : 6000)
    return () => clearTimeout(i)
  }, [notice])
  useEffect(() => {
    if (!rolling) return
    setNotice(undefined)
    const timer = setTimeout(
      () => {
        setShownRoll(v.turnNumber)
        if (total === 7) setNotice({ type: 'thief', who: v.turn })
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ROLL_MS,
    )
    return () => clearTimeout(timer)
  }, [rolling, total, v.turn, v.turnNumber])
  useEffect(() => {
    const prev = before.current
    before.current = v
    if (prev.turnNumber !== v.turnNumber || v.phase === 'won') {
      setNotice(undefined)
      setSheet((old) => (old === 'buy' ? undefined : old))
      return
    }
    if (v.lastPlay && prev.lastPlay?.version !== v.lastPlay.version) {
      const { type, who, gainedArmy } = v.lastPlay
      setNotice({ type, who, award: gainedArmy })
    }
    if (v.hand.length > prev.hand.length) {
      setSheet({ id: v.hand[v.hand.length - 1].id, drawn: true })
    }
  }, [v])

  if (v.phase === 'won')
    return (
      <>
        <Dawn />
        <Finish
          v={v}
          again={again}
          back={() => {
            session?.close()
            back()
          }}
        />
      </>
    )
  const title = mine ? t('Tu turno', 'Your turn') : t('Turno de ' + active, active + '’s turn')
  const deckText =
    v.remaining === 0
      ? t('Agotado', 'Empty')
      : canBuy
        ? t('Comprar carta', 'Buy card')
        : t('Mazo', 'Deck')
  return (
    <main className="table">
      <div className="rail">
        <People v={v} online={state.online} show={() => open('scores')} />
        {session ? (
          <button
            className="more"
            onClick={() => open('table')}
            aria-label={t('Opciones de mesa', 'Table options')}
          >
            <Ellipsis />
          </button>
        ) : (
          <button
            className="more"
            onClick={back}
            aria-label={t('Salir de la prueba', 'Exit practice')}
          >
            <ArrowLeft />
          </button>
        )}
      </div>
      <section className={'felt ' + (notice?.type === 'thief' ? 'quake' : '')}>
        <div className="table-heading" key={v.turnNumber}>
          <p>
            {!session ? t('Prueba · ', 'Practice · ') : ''}
            {t('Ronda ', 'Round ') + v.round}
          </p>
          <h1 aria-live="polite">{title}</h1>
        </div>
        <div className="tools">
          <Dice
            pair={v.dice}
            rolling={rolling}
            canRoll={canRoll}
            roll={() => {
              dismiss()
              send({ type: 'roll' })
            }}
          />
          <button
            className={'deck-tool ' + (!v.remaining ? 'spent' : '')}
            aria-label={deckText + ' · ' + v.remaining + ' ' + t('restantes', 'left')}
            disabled={!canBuy}
            onClick={() => open('buy')}
          >
            <span className="stack-visual">
              <Back />
              <span className="deck-count">{v.remaining}</span>
            </span>
            <span className="tool-label">{deckText}</span>
          </button>
        </div>
        <Hand hand={v.hand} turnNumber={v.turnNumber} inspect={(id) => open({ id })} />
        {notice &&
          !sheet &&
          (notice.type === 'thief' ? (
            <Robber mine={mine} close={dismiss} />
          ) : (
            <CardPlayed
              type={notice.type}
              who={v.players[notice.who].name}
              award={notice.award}
              close={dismiss}
            />
          ))}
      </section>
      <footer className="foot">
        {mine ? (
          <button
            className="end-turn"
            disabled={disabled || v.phase !== 'actions'}
            onClick={() => send({ type: 'end' })}
          >
            {t('Terminar turno', 'End turn')}
            <ArrowRight size={19} />
          </button>
        ) : (
          <span>{t('Tu mano es privada', 'Your hand is private')}</span>
        )}
      </footer>

      {sheet === 'table' && session && (
        <Sheet
          title={t('Mesa ', 'Table ') + session.save.code}
          onClose={close}
          className="table-menu"
        >
          <LanguageSwitch />
          <div className="stack">
            <button className="btn" onClick={() => open('invite')}>
              {t('Mostrar QR', 'Show QR')}
            </button>
            <button className="btn" onClick={() => open('leave')}>
              {v.seat === 0
                ? t('Cerrar la mesa', 'Close table')
                : t('Salir de la mesa', 'Leave table')}
            </button>
          </div>
        </Sheet>
      )}
      {sheet === 'invite' && session && (
        <Sheet title={t('Reconectar', 'Reconnect')} onClose={close} className="object-sheet">
          <Invitation code={session.save.code} active />
        </Sheet>
      )}
      {sheet === 'leave' && session && <Leave session={session} back={back} cancel={close} />}
      {sheet === 'scores' && (
        <Scores v={v} send={send} close={close} error={state.error} disabled={disabled} />
      )}
      {sheet === 'buy' && (
        <Sheet title={t('Comprar carta', 'Buy a card')} onClose={close} className="object-sheet">
          <Back />
          <p>
            {t(
              'Entrega 1 lana, 1 cereal y 1 mineral a la reserva. Recibirás una carta del mazo al azar.',
              'Pay 1 wool, 1 wheat and 1 ore to the supply. Draw one random card from the deck.',
            )}
          </p>
          <button className="btn" disabled={!canBuy} onClick={() => send({ type: 'buy' })}>
            {t('Ya he pagado · Robar', 'Paid · Draw card')}
          </button>
        </Sheet>
      )}
      {typeof sheet === 'object' && (
        <CardDetail
          key={sheet.id}
          v={v}
          modal={sheet}
          close={close}
          send={send}
          disabled={disabled}
        />
      )}
    </main>
  )
}
