import type { BayCard } from './engine'
import type { Good } from './map'
import { useText } from '../locale'
import { pieces, useWords } from './words'

export function Cargo({ kind }: { kind: Good }) {
  const symbol = {
    wood: (
      <>
        <path d="M5 22L20 13L31 16L35 25L19 35L7 32Z" fill="#844028" />
        {[
          [10, 27],
          [21, 30],
          [14, 17],
        ].map(([x, y]) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <path d="M-4-5L8-13Q16-16 17-5L4 5L-5 0Z" fill="#99512b" />
            <path d="M-4-5L8-13Q14-14 15-11L3-3Z" fill="#d99348" stroke="none" />
            <circle r="6.1" fill="#ffc676" />
            <circle r="2.7" fill="#ba652c" stroke="none" />
          </g>
        ))}
      </>
    ),
    clay: (
      <>
        {[
          [3, 20],
          [17, 24],
          [9, 12],
        ].map(([x, y]) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <path d="M0 0L8-6L21-3V5L13 11L0 8Z" fill="#b14227" />
            <path d="M0 0L13 3V11L0 8Z" fill="#ed6333" />
            <path d="M0 0L8-6L21-3L13 3Z" fill="#ffb05e" />
          </g>
        ))}
      </>
    ),
    wool: (
      <>
        <path
          fill="#fff5d5"
          d="M11 33Q1 32 6 22Q1 13 12 12Q15 3 23 10Q32 6 33 17Q42 22 33 29Q31 36 23 33Q13 39 11 33Z"
        />
        <path
          d="M9 29Q18 33 27 26Q33 28 34 21M12 19Q20 21 21 15M15 27Q11 24 16 22M23 23Q29 23 28 17"
          stroke="#cfac88"
          strokeWidth="2.5"
          fill="none"
        />
      </>
    ),
    grain: (
      <g transform="rotate(25 20 20)" fill="#ffb821">
        <path d="M20 3Q13 11 20 16Q27 11 20 3ZM20 36V15" strokeWidth="2.1" />
        {[11, 18, 25].map((y) => (
          <g key={y} transform={'translate(20 ' + y + ')'}>
            <path d="M0 8Q0 1-10-2Q-10 7 0 8Z" fill="#ffdd54" />
            <path d="M0 8Q0 1 10-2Q10 7 0 8Z" />
          </g>
        ))}
      </g>
    ),
    ore: (
      <>
        <path d="M3 26L9 12L22 6L34 16L37 29L24 35L10 34Z" fill="#596179" />
        <path d="M3 26L9 12L22 6L26 15L13 21Z" fill="#d4e4e6" />
        <path d="M13 21L26 15L23 27L10 34Z" fill="#98a5b8" />
        <path d="M26 15L34 16L37 29L23 27Z" fill="#75849e" />
      </>
    ),
  }
  return (
    <svg
      viewBox="0 0 40 40"
      className="bay-good"
      aria-hidden="true"
      stroke="#512b1f"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      {symbol[kind]}
    </svg>
  )
}

export function CargoList({ list }: { list: readonly Good[] }) {
  const { item } = useWords()
  return (
    <span className="bay-cost">
      {list.map((k, i) => (
        <span key={i} title={item(k)}>
          <Cargo kind={k} />
          <span className="sr">{' ' + item(k) + ' '}</span>
        </span>
      ))}
    </span>
  )
}

export function Boat({ i }: { i: number }) {
  return (
    <svg
      className={'boat fleet-' + i}
      viewBox="0 0 100 100"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g stroke="#0f2432" strokeWidth="3">
        <path d="M50 75V6" strokeWidth="5" />
        <path d="M50 5L27 10L50 17Z" fill="currentColor" />
        <path d="M54 9Q89 36 87 64L54 61Z" fill="currentColor" />
        <path d="M46 20Q23 43 15 69L46 64Z" fill="currentColor" />
        <path d="M5 67Q57 79 96 60L81 85Q50 98 18 86Z" fill="#703923" />
        <path d="M5 67Q57 79 96 60L89 72Q55 88 11 76Z" fill="#ffcb68" />
      </g>
      <path d="M54 12Q74 37 74 61L55 59Z" fill="#fff7d9" opacity=".27" />
      <path d="M43 28L22 63L42 61Z" fill="#321629" opacity=".22" />
      <path
        fill={i === 3 ? '#7841a2' : '#fff9e6'}
        d={
          [
            'M67 31L74 43L68 52L61 43Z',
            'M60 39H75V45H60Z',
            'M60 48L67 32L76 48Z',
            'M62 36H72V46H62Z',
          ][i]
        }
      />
      <path d="M22 84Q49 91 77 84" stroke="currentColor" strokeWidth="4" fill="none" />
    </svg>
  )
}

export function Outpost({ i, light }: { i: number; light: boolean }) {
  return (
    <svg viewBox="0 0 80 90" className={'outpost fleet-' + i} aria-hidden="true">
      <g stroke="#421f1a" strokeWidth="3" strokeLinejoin="round" fill="currentColor">
        {light ? (
          <>
            <path d="M19 78L30 28H52L62 79L41 87Z" />
            <path fill="#fff5cb" d="M25 51L55 44L58 57L22 65Z" />
            <path d="M24 13H57V35H24Z" fill="#ffec74" />
            <path d="M18 16L40 2L63 16ZM16 32H65V39H16Z" />
            <path d="M33 16V31M48 16V31" />
            <path d="M46 41L60 79L42 84Z" fill="#351632" stroke="none" opacity=".28" />
          </>
        ) : (
          <>
            <path d="M6 48L26 23L58 28L74 51V72L43 84L6 74Z" />
            <path d="M6 48L43 57L58 28M43 57V84" fill="none" />
            <path d="M6 48L26 23L58 28L43 57Z" fill="#fff" opacity=".32" />
            <path d="M6 48L43 57V84L6 74Z" fill="#281722" opacity=".25" />
            <path d="M16 50L32 32L41 34L26 53Z" fill="#fff6d5" stroke="none" />
          </>
        )}
      </g>
      <path fill="#49232a" d={light ? 'M34 82V66Q40 56 46 66V83Z' : 'M54 79V63L64 59V76Z'} />
    </svg>
  )
}

export function Face({ kind }: { kind: BayCard }) {
  const t = useText(),
    c = pieces[kind]
  return (
    <span className={'card-face bay-face face-' + c.tone}>
      <span className="card-name">{t(...c.name)}</span>
      <span className="picture">
        <img draggable="false" alt="" src={'/art/cards/' + c.art + '.webp'} />
      </span>
      <span className="print-text">
        <span>{t(...c.effect)}</span>
      </span>
      {kind === 'star' && <span className="medal" aria-hidden="true" />}
    </span>
  )
}
