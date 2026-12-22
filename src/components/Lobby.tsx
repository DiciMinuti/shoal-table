import { useState, type FormEvent } from 'react'
import { Check, Pencil, UserRoundMinus, UsersRound } from 'lucide-react'
import { useLocale, useText } from '../locale'
import { cleanName, type View } from '../table'
import {
  cleanCode,
  guest,
  permanent,
  printableCode,
  suggestName,
  recall,
  validCode,
  type Identity,
} from '../game/rooms'
import { type Snapshot, type Session } from '../session'
import { Page, Alert, House, Sheet } from './Panels'
import { Picture } from './Pictures'
import { Invitation } from './Invitation'

export function Join({
  code,
  enter,
  back,
  error = '',
  taken,
}: {
  code: string
  enter: (id: Identity) => void
  back: () => void
  error?: string
  taken?: string
}) {
  const { lang, t } = useLocale()
  const [value, setValue] = useState(code)
  const [suggestions] = useState(() => ({
    es: suggestName('es', taken),
    en: suggestName('en', taken),
  }))
  const [edited, setName] = useState<string>()
  const name = edited ?? suggestions[lang]
  const [problem, setProblem] = useState(error)
  function submit(e: FormEvent) {
    e.preventDefault()
    const id = cleanCode(value)
    if (!validCode(id)) {
      setProblem('code')
      return
    }
    try {
      enter(recall(id) ?? guest(id, name))
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'name')
    }
  }
  return (
    <Page title={t('Unirme a una mesa', 'Join a table')} onClose={back} className="simple join">
      <Picture kind="join" />
      <form className="stack" onSubmit={submit}>
        {code ? (
          <p>
            {t('Elige tu nombre para entrar en la mesa ', 'Choose your name to join table ')}
            {printableCode(code)}.
          </p>
        ) : (
          <>
            <p>
              {t(
                'Escanea el QR con la cámara del móvil o escribe aquí el código de la mesa.',
                'Scan the QR with your phone’s camera or enter the table code here.',
              )}
            </p>
            <label className="field">
              {t('Código de la mesa', 'Table code')}
              <input
                className="code"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                inputMode="text"
                maxLength={12}
                placeholder="ABC DEF"
                value={value}
                onChange={(e) => {
                  setProblem('')
                  setValue(e.target.value.toUpperCase())
                }}
                required
              />
            </label>
          </>
        )}
        <label className="field">
          {t('Tu nombre', 'Your name')}
          <input
            required
            value={name}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(e) => {
              setName(e.target.value)
              setProblem('')
            }}
            maxLength={18}
            autoComplete="nickname"
            autoCapitalize="words"
          />
        </label>
        <Alert code={problem} />
        <button className="btn">
          <UsersRound />
          {t('Unirme', 'Join table')}
        </button>
      </form>
    </Page>
  )
}

function EditName({ v, session, state }: { v: View; session: Session; state: Snapshot }) {
  const t = useText()
  const [name, setName] = useState(v.players[v.seat].name)
  const [edit, setEdit] = useState(false)
  const [problem, setProblem] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const next = cleanName(name)
      if (v.players.some((p, i) => i !== v.seat && p.name.toLowerCase() === next.toLowerCase())) {
        setProblem('taken')
        return
      }
      session.send({ type: 'rename', name: next })
      setEdit(false)
    } catch {
      setProblem('name')
    }
  }
  if (!edit)
    return (
      <button
        className="edit"
        aria-label={t('Cambiar mi nombre', 'Edit my name')}
        onClick={() => setEdit(true)}
      >
        <Pencil size={17} />
      </button>
    )
  return (
    <Sheet title={t('Tu nombre', 'Your name')} onClose={() => setEdit(false)}>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          {t('Nombre en la mesa', 'Name at the table')}
          <input
            autoFocus
            maxLength={18}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setProblem('')
            }}
            required
          />
        </label>
        <Alert code={problem} />
        <button disabled={state.pending || state.status !== 'ready'} className="btn">
          <Check />
          {t('Guardar', 'Save')}
        </button>
      </form>
    </Sheet>
  )
}

export function Lobby({
  session,
  v,
  state,
  back,
}: {
  session: Session
  v: View
  state: Snapshot
  back: () => void
}) {
  const t = useText()
  const host = v.seat === 0
  const temporary = !permanent(session.save.code)
  const [inviting, setInviting] = useState(host && temporary)
  const [remove, setRemove] = useState<number>()
  const [confirm, setConfirm] = useState(false)
  const full = v.players.length >= 3,
    online = state.online.every(Boolean),
    ready = state.status === 'ready' && !state.pending
  const exit = () => setConfirm(true)
  if (inviting)
    return (
      <Page
        title={t('Invitación', 'Invite')}
        onClose={v.players.length === 1 && temporary ? exit : () => setInviting(false)}
        className="simple"
      >
        <Invitation code={session.save.code} />
        {v.players.length > 1 && (
          <button className="btn open-lobby" onClick={() => setInviting(false)}>
            {t('Ver mesa', 'View table')} · {v.players.length}/4
          </button>
        )}
        {confirm && <Leave session={session} back={back} cancel={() => setConfirm(false)} />}
      </Page>
    )
  return (
    <Page onClose={exit} className="simple lobby" title={t('Sala de espera', 'Waiting room')}>
      <section className="seats">
        <Picture kind="join" />
        <p>
          {host
            ? t(
                'Cada persona entra con el mismo enlace o código. El turno sigue el orden de llegada.',
                'Everyone joins with the same link or code. Turns follow the order you join.',
              )
            : t(
                'La partida empezará cuando el anfitrión abra el juego.',
                'The host will start the game when everyone is ready.',
              )}
        </p>
        <ul className="lobby-people">
          {v.players.map((p, i) => (
            <li key={i}>
              <House seat={i} />
              <div>
                <b dir="auto">{p.name}</b>
                <small>
                  {[
                    i === v.seat ? t('Tú', 'You') : '',
                    i === 0 ? t('Anfitrión', 'Host') : '',
                    !state.online[i] && ready ? t('Sin conexión', 'Offline') : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </div>
              {i === v.seat ? (
                <EditName v={v} session={session} state={state} />
              ) : (
                host && (
                  <button
                    className="edit"
                    onClick={() => setRemove(i)}
                    aria-label={t('Quitar a ', 'Remove ') + p.name}
                  >
                    <UserRoundMinus size={18} />
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
        {host && (
          <>
            <button className="btn" onClick={() => setInviting(true)}>
              {t('Mostrar QR', 'Show QR')}
            </button>
            <button
              className="btn"
              disabled={!ready || !online || !full}
              onClick={() => session.send({ type: 'start', first: 0 })}
            >
              {state.status === 'connecting'
                ? t('Conectando…', 'Connecting…')
                : !full
                  ? t('Se necesitan 3 jugadores', 'Waiting for 3 players')
                  : t('Empezar partida', 'Start game')}
            </button>
            {!online && full && ready && <Alert code="absent" />}
          </>
        )}
      </section>
      {remove !== undefined && v.players[remove] && (
        <Sheet
          title={t('¿Retirar este asiento?', 'Remove this player?')}
          onClose={() => setRemove(undefined)}
        >
          <p>{v.players[remove].name}</p>
          <button
            className="btn"
            onClick={() => {
              session.send({ type: 'remove', who: remove })
              setRemove(undefined)
            }}
          >
            {t('Retirar', 'Remove')}
          </button>
        </Sheet>
      )}
      {confirm && <Leave session={session} back={back} cancel={() => setConfirm(false)} />}
    </Page>
  )
}

export function Leave({
  session,
  back,
  cancel,
}: {
  session: Session
  back: () => void
  cancel: () => void
}) {
  const t = useText()
  const { table, code } = session.save
  const keep = permanent(code)
  const live = session.snapshot().v?.phase !== 'lobby'
  return (
    <Sheet
      title={
        table ? t('¿Cerrar la mesa?', 'Close table?') : t('¿Salir de la mesa?', 'Leave this table?')
      }
      onClose={cancel}
    >
      <p>
        {table
          ? keep
            ? t(
                'Se cerrará para todos. Podréis empezar otra partida con el mismo QR.',
                'This closes the table for everyone. Start again with the same QR from any device.',
              )
            : t(
                'Se cerrará para todos y este QR dejará de funcionar.',
                'The table will close for everyone and the QR will expire.',
              )
          : live
            ? t(
                'Puedes volver desde este navegador. Tu asiento seguirá reservado.',
                'Return from this browser. Your seat will be saved.',
              )
            : t('Tu asiento quedará libre.', 'Your seat will be released.')}
      </p>
      <div className="stack">
        <button className="btn" onClick={cancel}>
          {t('Seguir en la mesa', 'Stay at the table')}
        </button>
        <button
          className="btn"
          onClick={() => {
            if (table || !live) session.close()
            back()
          }}
        >
          {table ? t('Cerrar la mesa', 'Close table') : t('Salir', 'Leave')}
        </button>
      </div>
    </Sheet>
  )
}
