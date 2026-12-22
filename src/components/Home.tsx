import { BookOpen, ChevronRight, House, Dices, UsersRound } from 'lucide-react'
import { LanguageSwitch, useText } from '../locale'

export type Choice = 'guide' | 'home' | 'temporary' | 'join'

export function Home({ choose, resume }: { choose: (s: Choice) => void; resume?: () => void }) {
  const t = useText()
  const actions = [
    ['guide', BookOpen, t('Cómo jugar', 'How to play')],
    ['home', House, t('Crear mesa permanente', 'Create permanent table')],
    ['temporary', Dices, t('Crear mesa temporal', 'Create temporary table')],
    ['join', UsersRound, t('Unirme a una mesa', 'Join a table')],
  ] as const
  return (
    <main className="home">
      <h1 className="wordmark">
        CATAN <span>COMPANION</span>
      </h1>
      <div className="top-lang">
        <LanguageSwitch />
      </div>
      <nav className="home-menu" aria-label={t('Menú principal', 'Main menu')}>
        {resume && (
          <button className="resume" onClick={resume}>
            {t('Volver a mi partida', 'Resume my game')} <ChevronRight size={18} />
          </button>
        )}
        {actions.map(([key, Icon, label]) => (
          <button key={key} className="menu-row" onClick={() => choose(key)}>
            <Icon className="menu-icon" strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
            <ChevronRight className="chevron" aria-hidden="true" />
          </button>
        ))}
      </nav>
    </main>
  )
}
