import { useEffect, useState, useSyncExternalStore, lazy, Suspense } from 'react'
import { Dawn } from './components/Dawn'
import { Home, type Choice } from './components/Home'
import { Guide } from './components/Guide'
import { Join, Lobby } from './components/Lobby'
import { Picture } from './components/Pictures'
import { Alert, Page } from './components/Panels'
import { Invitation } from './components/Invitation'
import {
  host,
  makeCode,
  permanent,
  recall,
  suggestName,
  validCode,
  roomPath,
  type Identity,
} from './game/rooms'
import { Session } from './session'
import { useLocale, useText } from './locale'

const Game = lazy(() => import('./game/Game'))
const Practice = lazy(() => import('./game/Practice'))
const Bay = lazy(() => import('./bay/Bay'))

type Route = { hash: string; identity?: Identity }
function route(hash = location.hash): Route {
  const code = hash.split('/')[1] || ''
  return { hash, identity: hash.startsWith('#mesa/') && validCode(code) ? recall(code) : undefined }
}

export function App() {
  const { lang, t } = useLocale()
  const [{ hash, identity }, setRoute] = useState(() => route())
  const code = hash.startsWith('#mesa/') ? hash.slice(6) : ''
  const recent = recall()
  useEffect(() => {
    const sync = () => setRoute(route())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])
  const go = (next: string, id?: Identity) => {
    const url = location.pathname + location.search + next
    if (hash !== next) history.pushState(null, '', url)
    setRoute(id ? { hash: next, identity: id } : route(next))
  }
  const back = () => go('')
  const enter = (s: Identity) => go(roomPath(s.code), s)
  function choose(kind: Choice) {
    if (kind === 'guide' || kind === 'join') go('#' + kind)
    else if (kind === 'home') go('#qr/' + makeCode(true))
    else enter(host(suggestName(lang)))
  }
  if (identity) return <Room key={identity.key} identity={identity} enter={enter} back={back} />
  return (
    <>
      <Dawn />
      {hash.startsWith('#qr/') && hash.length === 12 && validCode(hash.slice(4)) ? (
        <Page title={t('Mesa permanente', 'Permanent table')} onClose={back} className="simple">
          <Invitation code={hash.slice(4)} />
        </Page>
      ) : hash === '#guide' || hash === '#print' ? (
        <Guide
          print={hash === '#print'}
          back={() => go(hash === '#guide' ? '' : '#guide')}
          showPrint={() => go('#print')}
          practice={() => go('#practice')}
          bay={() => go('#bay')}
        />
      ) : hash === '#bay' ? (
        <Suspense fallback={<Loading />}>
          <Bay back={() => go('#guide')} />
        </Suspense>
      ) : hash === '#practice' ? (
        <Suspense fallback={<Loading />}>
          <Practice back={() => go('#guide')} />
        </Suspense>
      ) : hash === '#join' || code ? (
        <Join
          key={hash}
          back={back}
          code={validCode(code) ? code : ''}
          enter={enter}
          error={code && !validCode(code) ? 'code' : ''}
        />
      ) : (
        <Home choose={choose} resume={recent ? () => enter(recent) : undefined} />
      )}
    </>
  )
}

function Loading() {
  const t = useText()
  return (
    <div className="loading" role="status">
      {t('Preparando la mesa…', 'Setting the table…')}
    </div>
  )
}

function Room({
  identity,
  enter,
  back,
}: {
  identity: Identity
  enter: (s: Identity) => void
  back: () => void
}) {
  const t = useText()
  const [session] = useState(() => new Session(identity))
  const state = useSyncExternalStore(session.subscribe, session.snapshot)
  const { v, error, status, volatile } = state
  const [warningHidden, hideWarning] = useState(false)
  const missingInvitation = permanent(identity.code) && status === 'offline' && error === 'missing'
  useEffect(() => {
    void session.start()
    const resume = () => {
      if (!document.hidden && session.snapshot().status === 'offline') void session.start()
    }
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      session.stop()
    }
  }, [session])
  if (!v && status === 'denied' && error === 'taken')
    return (
      <>
        <Dawn />
        <Join
          code={identity.code}
          error="suggestion"
          taken={identity.name}
          enter={enter}
          back={back}
        />
      </>
    )
  if (!v)
    return (
      <>
        <Dawn />
        <Page className="simple" title={t('Unirme a una mesa', 'Join a table')} onClose={back}>
          <Picture kind="join" />
          {status === 'connecting' ? (
            <p role="status">{t('Conectando…', 'Connecting…')}</p>
          ) : status === 'closed' && error === 'closed' ? (
            <p>{t('Mesa cerrada', 'Table closed')}</p>
          ) : missingInvitation ? (
            <p>
              {t(
                'La mesa anterior no está disponible. Si ya terminó, puedes abrir una nueva con el mismo QR.',
                'The previous table is unavailable. If that game is over, you can start a new one with this QR.',
              )}
            </p>
          ) : (
            <Alert code={error} />
          )}
          <div className="stack">
            {status === 'offline' && (
              <button className="btn" onClick={() => void session.start()}>
                {t('Reintentar', 'Retry')}
              </button>
            )}
            {missingInvitation && (
              <button className="btn" onClick={session.reopenInvitation}>
                {t('Abrir otra partida', 'Start a new game')}
              </button>
            )}
            {status !== 'connecting' && (
              <button className="btn" onClick={back}>
                {t('Ir al menú', 'Main menu')}
              </button>
            )}
          </div>
        </Page>
      </>
    )
  return (
    <>
      {v.phase === 'lobby' ? (
        <>
          <Dawn />
          <Lobby session={session} state={state} v={v} back={back} />
        </>
      ) : (
        <Suspense fallback={<Loading />}>
          <Game key={v.id} session={session} v={v} state={state} back={back} />
        </Suspense>
      )}
      {(error || (volatile && !warningHidden)) && (
        <div className="message">
          <Alert
            code={error || (volatile ? 'volatile' : '')}
            dismiss={
              !error ? () => hideWarning(true) : status === 'ready' ? session.clearError : undefined
            }
          />
          {status === 'offline' && (
            <button className="btn" onClick={() => void session.start()}>
              {t('Reconectar', 'Reconnect')}
            </button>
          )}
        </div>
      )}
    </>
  )
}
