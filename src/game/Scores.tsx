import { useEffect, useState } from 'react'
import { Minus, Plus, Trophy } from 'lucide-react'
import { useText } from '../locale'
import { Alert, House, Sheet } from '../components/Panels'
import { bonus, type View, type Move } from '../table'

export type Send = (move: Move) => void

export function Scores({
  v,
  send,
  close,
  error,
  disabled,
}: {
  v: View
  send: Send
  close: () => void
  error: string
  disabled: boolean
}) {
  const t = useText(),
    host = v.seat === 0
  const [draft, setBoard] = useState(() => v.players.map((p) => p.board))
  const [draftRoad, setRoad] = useState(v.road)
  const board = host ? draft : v.players.map((p) => p.board)
  const road = host ? draftRoad : v.road
  const [confirm, setConfirm] = useState(false)
  useEffect(() => setConfirm(false), [v.turnNumber])
  const atTurn = v.players[v.turn].name
  const adjust = (i: number, amount: number) =>
    setBoard((prev) => prev.map((n, j) => (i === j ? n + amount : n)))
  const update = (finish: boolean) => {
    send({ type: 'scores', board, road, finish })
    if (!finish) close()
    else setConfirm(false)
  }
  return (
    <Sheet
      title={confirm ? t('¿Terminar partida?', 'End game?') : t('Marcador', 'Scores')}
      className={confirm ? '' : 'scores object-sheet'}
      onClose={close}
    >
      {confirm ? (
        <>
          <p>
            {t('Vas a confirmar la victoria de ', 'You’re confirming the win for ')}
            <b dir="auto">{atTurn}</b>
            {t(
              '. Se revelarán los puntos de las cartas de toda la mesa.',
              '. Everyone’s victory card points will be revealed.',
            )}
          </p>
          <div className="stack">
            <button className="btn" onClick={() => setConfirm(false)}>
              {t('Revisar puntos', 'Review scores')}
            </button>
            <button className="btn" onClick={() => update(true)} disabled={disabled}>
              {t('Confirmar victoria', 'Confirm winner')}
            </button>
          </div>
        </>
      ) : (
        <>
          <Trophy aria-hidden="true" />
          <p>
            {host
              ? t(
                  'Suma 1 por poblado y 2 por ciudad. Las cartas y premios se añaden automáticamente.',
                  'Add 1 per settlement and 2 per city. Cards and awards count automatically.',
                )
              : t(
                  'El anfitrión anota los puntos del tablero. Los puntos de tus cartas solo los ves tú.',
                  'The host records board points. Only you see your victory card points.',
                )}
          </p>
          <ul className="score-list">
            {v.players.map((p, i) => {
              const n = board[i],
                total = n + bonus({ army: v.army, road }, i) + p.secret
              const details = [
                total !== n ? t(n + ' del tablero', n + ' from board') : '',
                p.secret ? t('+' + p.secret + ' en cartas', '+' + p.secret + ' from cards') : '',
                v.army === i ? t('+2 por ejército', '+2 for army') : '',
                road === i ? t('+2 por ruta', '+2 for route') : '',
              ]
                .filter(Boolean)
                .join(' · ')
              return (
                <li key={i}>
                  <div className="score-top">
                    <House seat={i} />
                    <b dir="auto">{p.name}</b>
                    {host ? (
                      <div className="stepper">
                        <button
                          aria-label={t('Restar a ', 'Subtract from ') + p.name}
                          onClick={() => adjust(i, -1)}
                          disabled={n <= 2}
                        >
                          <Minus />
                        </button>
                        <output aria-label={t('Puntos de ', 'Points for ') + p.name}>
                          {total}
                        </output>
                        <button
                          aria-label={t('Sumar a ', 'Add to ') + p.name}
                          onClick={() => adjust(i, 1)}
                          disabled={n >= 13}
                        >
                          <Plus />
                        </button>
                      </div>
                    ) : (
                      <strong>
                        {total} {t('pts', 'VP')}
                      </strong>
                    )}
                  </div>
                  {details && <small>{details}</small>}
                  {p.knights > 0 && (
                    <small>
                      {p.knights === 1
                        ? t('1 caballero jugado', '1 knight played')
                        : t(p.knights + ' caballeros jugados', p.knights + ' knights played')}
                    </small>
                  )}
                </li>
              )
            })}
          </ul>
          {host && (
            <>
              <label className="field">
                {t('Ruta más larga · Mínimo 5 tramos', 'Longest route · At least 5 segments')}
                <select
                  value={road ?? -1}
                  onChange={(e) =>
                    setRoad(Number(e.target.value) === -1 ? null : Number(e.target.value))
                  }
                >
                  <option value={-1}>{t('Sin asignar', 'Unclaimed')}</option>
                  {v.players.map((p, i) => (
                    <option value={i} key={i}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <Alert code={error} />
              <div className="stack">
                <button className="btn" onClick={() => update(false)} disabled={disabled}>
                  {t('Guardar puntos', 'Save scores')}
                </button>
                <button className="btn" onClick={() => setConfirm(true)} disabled={disabled}>
                  {t('Terminar partida', 'End game')}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}

export function Finish({ v, again, back }: { v: View; again?: () => void; back: () => void }) {
  const t = useText()
  return (
    <main className="finish">
      <article className="parchment">
        <Trophy aria-hidden="true" />
        <h1>
          {t('Victoria de ', 'Winner · ')}
          <bdi>{v.players[v.turn].name}</bdi>
        </h1>
        <p>{t('Ronda ', 'Round ') + v.round}</p>
        <ul className="score-list">
          {v.players.map((p, i) => (
            <li key={i}>
              <div className="score-top">
                <House seat={i} />
                <b dir="auto">{p.name}</b>
                <strong>
                  {p.score} {t('pts', 'VP')}
                </strong>
              </div>
              <small>
                {t('Tablero', 'Board')} {p.board}
                {p.secret > 0 && ' · ' + t('Cartas', 'Cards') + ' +' + p.secret}
                {v.army === i && t(' · Gran Ejército +2', ' · Largest Army +2')}
                {v.road === i && t(' · Ruta más larga +2', ' · Longest route +2')}
              </small>
            </li>
          ))}
        </ul>
        <div className="stack">
          {again && (
            <button className="btn" onClick={again}>
              {t('Otra partida', 'Play again')}
            </button>
          )}
          <button className="btn" onClick={back}>
            {t('Volver al menú', 'Back to menu')}
          </button>
        </div>
      </article>
    </main>
  )
}
