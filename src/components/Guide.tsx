import { ArrowUpRight, FileDown, Dices, Boxes } from 'lucide-react'
import { Page } from './Panels'
import { Picture } from './Pictures'
import { useLocale } from '../locale'

const pdf = {
  es: 'https://devirinvestments.s3.eu-west-1.amazonaws.com/media/8436017220100-Rules-ES-2.pdf',
  en: 'https://www.catan.com/sites/default/files/2025-03/CN3081%20CATAN%E2%80%93The%20Game%20Rulebook%20secure%20%281%29.pdf',
}
type Props = { back: () => void; practice: () => void; print: boolean; showPrint: () => void }
export function Guide({ back, practice, print, showPrint }: Props) {
  const { lang, t } = useLocale()
  return (
    <Page
      title={print ? t('Qué imprimir', 'What to print') : t('Cómo jugar', 'How to play')}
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
              'Jugad con el tablero y un móvil por persona. Gana quien llegue a 10 puntos en su turno.',
              'Play on your board with one phone per person. Reach 10 points on your turn to win.',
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
              {t('Reglamento oficial (PDF)', 'Official rules (PDF)')}
            </a>
            <button className="btn" onClick={practice}>
              <Dices />
              {t('Probar un turno', 'Try a turn')}
            </button>
            <button className="btn" onClick={showPrint}>
              <Boxes />
              {t('Qué imprimir', 'What to print')}
            </button>
          </div>
        </>
      )}
    </Page>
  )
}
