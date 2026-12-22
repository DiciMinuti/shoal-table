import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ArrowLeft, X } from 'lucide-react'
import { LanguageSwitch, useText } from '../locale'

type Content = { children: ReactNode; title: string; onClose: () => void; className?: string }
export function Page({ children, title, onClose, className = '' }: Content) {
  const t = useText()
  return (
    <main className="page">
      <div className="page-top">
        <LanguageSwitch />
      </div>
      <article className={'parchment page-sheet ' + className}>
        <button type="button" className="back" onClick={onClose}>
          <ArrowLeft size={19} aria-hidden="true" />
          {t('Volver', 'Back')}
        </button>
        <h1>{title}</h1>
        {children}
      </article>
    </main>
  )
}

export function Sheet({ children, title, onClose, className = '' }: Content) {
  const t = useText(),
    id = useId(),
    ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={'parchment sheet ' + className}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose()
        }
      }}
    >
      <button type="button" className="close" aria-label={t('Cerrar', 'Close')} onClick={onClose}>
        <X size={23} />
      </button>
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  )
}

export function House({ seat }: { seat: number }) {
  return (
    <svg viewBox="0 0 42 46" className={'piece seat-' + seat} aria-hidden="true">
      <path fill="currentColor" d="M3 19L13 5L31 8L40 19V34L24 42L3 36Z" />
      <path fill="#fff" opacity=".28" d="M3 19L13 5L31 8L22 24Z" />
      <path fill="#221223" opacity=".24" d="M3 19L22 24L24 42L3 36Z" />
      <path fill="#210d16" opacity=".54" d="M28 40V29L34 26V37Z" />
      <path
        fill="none"
        stroke="#35131c"
        opacity=".25"
        strokeLinejoin="round"
        strokeWidth="1.3"
        d="M3 19L13 5L31 8L40 19V34L24 42L3 36Z M3 19L22 24L31 8M22 24L24 42"
      />
    </svg>
  )
}

const problems: Record<string, [string, string]> = {
  code: ['El código tiene 6 u 8 caracteres.', 'Codes have 6 or 8 characters.'],
  name: ['Escribe un nombre de hasta 18 caracteres.', 'Enter a name of up to 18 characters.'],
  taken: ['Ese nombre ya está en la mesa. Elige otro.', 'That name is taken. Pick another.'],
  suggestion: [
    'El nombre anterior ya estaba en uso. Te proponemos otro.',
    'Your previous name was taken. We suggested another.',
  ],
  seat: ['Este asiento no está disponible.', 'This seat is unavailable.'],
  inProgress: [
    'La partida ya ha empezado. Vuelve desde el navegador que usaste al entrar.',
    'Already playing. Return on the browser you joined with.',
  ],
  full: ['Ya hay cuatro personas en esta mesa.', 'All four seats are taken.'],
  count: ['Hacen falta 3 o 4 jugadores.', 'Gather 3 or 4 players.'],
  wait: ['Espera a tu turno.', 'Wait for your turn.'],
  locked: ['Esa acción ya no está disponible.', 'That action is unavailable.'],
  stale: [
    'La mesa ha cambiado. Revisa la última jugada.',
    'The table changed. Check the last move.',
  ],
  score: ['Revisa los puntos del tablero.', 'Check the board scores.'],
  win: [
    'El jugador de turno necesita al menos 10 puntos para ganar.',
    'The active player needs at least 10 points to win.',
  ],
  used: ['Ya has jugado una carta en este turno.', 'You already played a card this turn.'],
  point: ['Este punto ya cuenta para tu victoria.', 'This point already counts toward your total.'],
  new: ['Disponible en tu próximo turno.', 'Available on your next turn.'],
  roll: ['Tira los dados primero.', 'Roll the dice first.'],
  host: ['Solo el anfitrión puede hacerlo.', 'Only the host can do this.'],
  empty: ['Se ha agotado el mazo.', 'The deck is empty.'],
  occupied: [
    'Tu mesa está abierta en otra pestaña. Vuelve a ella o ciérrala antes de conectar.',
    'Your table is already open. Return to the other tab or close it first.',
  ],
  offline: [
    'Sin conexión. Comprueba la red y mantén abierta la mesa en el dispositivo del anfitrión.',
    'Disconnected. Check your network and keep the table open on the host device.',
  ],
  missing: [
    'No encuentro la mesa. Revisa el código y pide al anfitrión que la abra.',
    'Table not found. Check the code and ask the host to open it.',
  ],
  duplicate: ['Tu asiento está abierto en otra pestaña.', 'Your seat is open in another tab.'],
  removed: ['Ya no estás en la sala de espera.', 'You are no longer in this lobby.'],
  closed: ['El anfitrión ha cerrado la mesa.', 'The host has closed the table.'],
  absent: [
    'Espera a los jugadores desconectados o retira sus asientos.',
    'Wait for disconnected players or remove their seats.',
  ],
  volatile: [
    'Este navegador no guarda la partida. Mantén esta pestaña abierta.',
    'This browser cannot save the game. Keep this tab open.',
  ],
}
export function useProblem() {
  const t = useText()
  return (code: string) => t(...(problems[code] ?? problems.locked))
}

export function Alert({ code, dismiss }: { code?: string; dismiss?: () => void }) {
  const describe = useProblem(),
    t = useText()
  if (!code) return null
  return (
    <div role="alert" className="alert">
      {describe(code)}
      {dismiss && (
        <button aria-label={t('Descartar aviso', 'Dismiss message')} onClick={dismiss}>
          <X size={18} />
        </button>
      )}
    </div>
  )
}
