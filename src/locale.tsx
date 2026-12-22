import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Language = 'es' | 'en'
type Translate = (es: string, en: string) => string
const english: Translate = (_, en) => en
const spanish: Translate = (es) => es
const Locale = createContext<{ lang: Language; select: (lang: Language) => void; t: Translate }>({
  lang: 'es',
  select: () => {},
  t: spanish,
})

export function preferred(stored: string | null, locales: readonly string[]): Language {
  if (stored === 'en' || stored === 'es') return stored
  for (const locale of locales) {
    const tag = locale.split('-')[0].toLowerCase()
    if (tag === 'es' || tag === 'en') return tag
  }
  return 'en'
}

const slot = 'cc.language'
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, select] = useState<Language>(() => {
    let saved = null
    try {
      saved = localStorage.getItem(slot)
    } catch {
      /* Browsers may block storage. */
    }
    return preferred(
      saved,
      navigator.languages?.length ? navigator.languages : [navigator.language],
    )
  })
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(slot, lang)
    } catch {
      /* Keep the choice in memory. */
    }
  }, [lang])
  return (
    <Locale.Provider value={{ lang, select, t: lang === 'es' ? spanish : english }}>
      {children}
    </Locale.Provider>
  )
}

export const useLocale = () => useContext(Locale)
export const useText = () => useLocale().t
export function LanguageSwitch() {
  const { lang, select, t } = useLocale()
  return (
    <div className="lang" role="group" aria-label={t('Idioma', 'Language')}>
      {(['es', 'en'] as const).map((tag) => (
        <button
          type="button"
          lang={tag}
          key={tag}
          aria-label={tag === 'es' ? 'Español' : 'English'}
          aria-pressed={lang === tag}
          onClick={() => select(tag)}
        >
          {tag.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
