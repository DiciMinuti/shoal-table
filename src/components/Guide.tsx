import { ArrowUpRight, FileDown, Dices, Boxes, Sailboat } from 'lucide-react'
import { Page } from './Panels'
import { Picture } from './Pictures'
import { useLocale } from '../locale'

const pdf = {
  es: 'https://devirinvestments.s3.eu-west-1.amazonaws.com/media/8436017220100-Rules-ES-2.pdf',
  en: 'https://www.catan.com/sites/default/files/2025-03/CN3081%20CATAN%E2%80%93The%20Game%20Rulebook%20secure%20%281%29.pdf',
}
type Props = {
  back: () => void
  practice: () => void
  bay: () => void
  print: boolean
  showPrint: () => void
}
export function Guide({ back, practice, bay, print, showPrint }: Props) {
  const { lang, t } = useLocale()
  return (
    <Page
      title={
        print
          ? t('Imprimir tablero y recursos', 'Print board and resources')
          : t('Cómo jugar', 'How to play')
      }
      onClose={back}
      className="simple"
    >
      {print ? (
        <>
          <Picture kind="print" />
          <p>
            {t(
              'Imprime el tablero, las piezas y 19 fichas de cada recurso. Las cajas son opcionales. En el móvil tendrás los dados, las cartas de desarrollo y el marcador.',
              'Print the board, pieces and 19 tokens of each resource. Boxes are optional. Your phone handles the dice, development cards and scores.',
            )}
          </p>
          <div className="stack">
            <a
              className="btn"
              href="https://makerworld.com/en/collections/45253849-catan"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ArrowUpRight />
              {t('Ver colección en MakerWorld', 'View MakerWorld collection')}
            </a>
          </div>
        </>
      ) : (
        <>
          <Picture kind="rules" />
          <p>
            {t(
              'Si ya tenéis tablero, fichas y recursos, solo os falta un móvil por jugador. La app se encarga de las cartas de desarrollo, los dados, los turnos y la puntuación.',
              'Got a board, pieces and resources? All you need is one phone per player. The app handles development cards, dice rolls, turns and scoring.',
            )}
          </p>
          <div className="stack">
            <a
              className="btn"
              href={pdf[lang]}
              hrefLang={lang}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileDown />
              {t('Reglamento oficial del juego', 'Official game rules')}
            </a>
            <button className="btn" onClick={practice}>
              <Dices />
              {t('Turno de prueba', 'Practice turn')}
            </button>
            <button className="btn" onClick={bay}>
              <Sailboat />
              {t('Practicar con bots', 'Practice with bots')}
            </button>
            <button className="btn" onClick={showPrint}>
              <Boxes />
              {t('Imprimir tablero y recursos', 'Print board and resources')}
            </button>
          </div>
        </>
      )}
    </Page>
  )
}
