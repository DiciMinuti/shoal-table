import { useEffect, useRef, useState, useReducer, type ReactNode } from 'react'

import QRCode from 'qrcode'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Copy,
  Dices,
  EyeOff,
  HandCoins,
  House,
  Layers,
  Menu,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  Smartphone,
  Trophy,
  Users,
  X,
  Share2,
  Mountain,
  Wheat,
  Trees,
  BrickWall,
  Cloud,
  Shield,
  Route,
  Star,
} from 'lucide-react'
import { cards, costs, covers, empty, goods, total, type View } from './table.ts'
import { codePattern, forget, openRoom, saved, Session, type Save } from './session.ts'

const rules = 'https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf'
const repo = 'https://github.com/DiciMinuti/shoal-table'
const symbols = [Trees, BrickWall, Cloud, Wheat, Mountain]
const notes = [
  'Move the robber and take a random card from a neighbor of its new hex.',
  'Place two legal roads for free, or one if only one piece remains.',
  'Take two available resources from the bank.',
  'Collect all cards of one resource from the other players.',
  'Counts toward ten immediately. Only you see it until the game ends.',
]
const colors = ['Coral', 'Ocean', 'Amber', 'Pine']
function Flag({ i }: { i: number }) {
  return <span title={colors[i]} aria-label={colors[i]} className={'flag f' + i} />
}
function Mark() {
  return (
    <span className="brand">
      <img src="/mark.svg" alt="" width="34" />
      Shoal
    </span>
  )
}
function Practice() {
  const [choice, set] = useState(0)
  return (
    <details>
      <summary>Try a roll together</summary>
      <Dice a={[5, 3]} />
      <p>
        You have a city and a settlement on the same forest marked 8. The robber is elsewhere. How
        much lumber do you collect?
      </p>
      <div className="row">
        {[1, 2, 3].map((n) => (
          <button key={n} aria-pressed={choice === n} onClick={() => set(n)}>
            {n}
          </button>
        ))}
      </div>
      <p role="status">
        {choice === 3
          ? 'Exactly. The city earns two and the settlement earns one. Enter 3 under Lumber for your name.'
          : choice
            ? 'Count one for the settlement and two for the city. Try again.'
            : 'Pick a number above.'}
      </p>
    </details>
  )
}
function Guide() {
  return (
    <div className="guide">
      <h2>Your first game</h2>
      <p>
        Race to <strong>10 points on your own turn</strong>. You start with two. A settlement is
        worth one, a city two. The board stays on your table.
      </p>
      <details open>
        <summary>1 · Set out the island</summary>
        <p>
          For 3–4 players, set out 19 land hexes in rows of 3, 4, 5, 4, 3. Use four forests, four
          pastures, four fields, three hills, three mountains and one desert. Save the ships for
          another game.
        </p>
        <p>
          Put numbers on all but the desert. Keep 6s and 8s apart. The robber starts on the desert.
          Use the{' '}
          <a href={rules + '#page=3'} target="_blank" rel="noreferrer">
            beginner map
          </a>{' '}
          for positions or{' '}
          <a href="/first-game.pdf" target="_blank">
            print the one-page guide and spare markers (PDF)
          </a>
          .
        </p>
      </details>
      <details>
        <summary>2 · Choose starting corners</summary>
        <p>
          Take 5 settlements, 4 cities and 15 roads per color. Join in clockwise order, starting
          with the first player. Place one settlement on a corner and a road touching it. Go around
          once, then back in reverse order for the second pair. Leave at least one empty corner
          between any two buildings.
        </p>
        <p>
          Take one resource per productive hex by your second settlement. If you used the beginner
          map, use the starred settlement instead. The host deals these on the screen.
        </p>
      </details>
      <details>
        <summary>3 · Roll and collect</summary>
        <p>
          Roll once. Everyone collects from matching numbered hexes unless blocked by the robber.
          For example, an 8 on a forest gives every adjacent settlement one lumber and every
          adjacent city two. The roller enters all payouts together.
        </p>
        <p>
          Forests give lumber, hills brick, pastures wool, fields grain and mountains ore. Try to
          start near several numbers, especially 6 and 8.
        </p>
        <p>
          On a 7 nobody collects. Anyone with over seven resources returns half, rounded down. Move
          the robber to another hex and take one random resource from a player there if possible.
        </p>
      </details>
      <Practice />
      <details>
        <summary>4 · Trade and build</summary>
        <p>
          Negotiate aloud. The active player can offer a trade. The other player accepts on their
          phone. Trade four alike with the bank for one, three with a generic harbor, or two of the
          resource shown on your harbor. You need a building at that harbor.
        </p>
        <p>
          Use Build to pay and put pieces on the board. Extend roads from your network and build at
          a free corner connected to your road. Upgrade a settlement by replacing it with a city.
        </p>
        <p>
          Play at most one development card per turn, even before rolling. A new card waits until
          your next turn, except a hidden point.
        </p>
      </details>
      <details>
        <summary>5 · Get to ten</summary>
        <p>
          Longest road and largest army each add two points. The host assigns the road award for the
          longest continuous route of at least five segments. Don’t count a branch twice. Other
          players’ buildings interrupt the route. Keep the current holder on a tie if still
          eligible, otherwise leave tied routes unclaimed. The first to play three knights takes the
          army award until overtaken.
        </p>
        <p>
          Shoal totals points including hidden cards. Check placements, harbors and robber targets
          together. The host can undo the last move from the menu.
        </p>
      </details>
      <p>
        <a href={rules} target="_blank" rel="noreferrer">
          Official base-game rules ↗
        </a>
      </p>
    </div>
  )
}
function Sheet({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label="Table options"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Home({ start, guide }: { start: (s: Save) => void; guide: () => void }) {
  const invite = new URLSearchParams(location.search).get('join')?.toUpperCase() || ''
  const [mode, set] = useState(invite ? 'join' : ''),
    [code, change] = useState(invite),
    [name, rename] = useState(''),
    [error, fail] = useState('')
  const last = saved()
  const choices = [
    ['host', 'Host a table', 'Invite friends with a QR code', Users],
    ['join', 'Join a table', 'Enter your host’s code', QrCode],
    ['pass', 'Share one phone', 'Pass it around between turns', Smartphone],
  ] as const
  return (
    <main className="home">
      <div className="coast">
        <div className="seal">
          <img width="34" src="/mark.svg" alt="" /> TABLETOP COMPANION
        </div>
      </div>
      <div className="landing">
        <div className="intro">
          {!mode ? (
            <>
              <h1>Shoal</h1>
              <p className="tag">
                Cards, dice and scoring for your physical <strong>CATAN</strong> board.
              </p>
              <div className="meta">
                <span>3–4 players</span>
                <span>Base game</span>
                <span>No account</span>
              </div>
              {last && (
                <button className="wide resume" onClick={() => start(last)}>
                  Resume {last.pass ? 'shared table' : last.code} · {last.name}
                  <ArrowRight />
                </button>
              )}
              <div className="choices">
                {choices.map(([id, title, sub, Icon]) => (
                  <button key={id} className={'choice ' + id} onClick={() => set(id)}>
                    <Icon />
                    <span>
                      <strong>{title}</strong>
                      <small>{sub}</small>
                    </span>
                    <ChevronRight size={19} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <button
                className="link"
                onClick={() => {
                  set('')
                  fail('')
                }}
              >
                <ArrowLeft /> Back
              </button>
              <h2>{choices.find((c) => c[0] === mode)?.[1]}</h2>
              <p>
                {mode === 'pass'
                  ? 'Add the first player here. You’ll add the others in seating order.'
                  : mode === 'host'
                    ? 'You go first. Keep this screen open so everyone stays connected.'
                    : 'Use the same Wi-Fi as the host for the best connection.'}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  try {
                    if (mode === 'join' && !codePattern.test(code))
                      throw Error('Use the six letters or numbers shown by the host.')
                    if (last && mode === 'join' && last.code === code) {
                      start(last)
                      return
                    }
                    const save = openRoom(name, mode === 'pass', mode === 'join' ? code : '')
                    if (!last || confirm('Replace your saved table on this device?')) start(save)
                  } catch (e) {
                    fail((e as Error).message)
                  }
                }}
              >
                {mode === 'join' && (
                  <label>
                    Table code
                    <input
                      value={code}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder="ABC234"
                      maxLength={6}
                      onChange={(e) => change(e.target.value.toUpperCase().trim())}
                    />
                  </label>
                )}
                <label>
                  {mode === 'pass' ? 'First player' : 'Your name'}
                  <input
                    required
                    maxLength={20}
                    autoComplete="off"
                    placeholder="Choose a nickname"
                    value={name}
                    onChange={(e) => rename(e.target.value)}
                  />
                </label>
                {error && <p role="alert">{error}</p>}
                <button className="primary wide" disabled={!name.trim()}>
                  {mode === 'join' ? 'Join table' : 'Create table'}
                  <ArrowRight />
                </button>
              </form>
            </>
          )}
          <button className="link learn" onClick={guide}>
            <BookOpen size={19} /> How to play
          </button>
        </div>
        <footer>
          Unofficial fan project ·{' '}
          <a href={repo} target="_blank" rel="noreferrer">
            Open source ↗
          </a>
        </footer>
      </div>
    </main>
  )
}
function Invite({ code }: { code: string }) {
  const link = location.origin + '/?join=' + code
  const [qr, setQR] = useState(''),
    [label, set] = useState('Copy link')
  useEffect(() => {
    QRCode.toDataURL(link, { width: 480, margin: 4, color: { dark: '#103c39' } }).then(setQR)
  }, [link])
  return (
    <div className="invite">
      <h2>Join my table</h2>
      <p>Scan with your camera or enter the code.</p>
      {qr && <img src={qr} alt={'Join table ' + code} width="190" height="190" />}
      <strong className="code">{code}</strong>
      <div className="row center">
        <button
          className="link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link)
              set('Copied!')
            } catch {
              prompt('Copy your link', link)
            }
          }}
        >
          <Copy />
          {label}
        </button>
        {typeof navigator.share === 'function' && (
          <button
            className="link"
            onClick={() => navigator.share({ url: link, title: 'Join Shoal' }).catch(() => {})}
          >
            <Share2 />
            Share
          </button>
        )}
      </div>
    </div>
  )
}
function Lobby({ s, v }: { s: Session; v: View }) {
  const [name, set] = useState('')
  return (
    <div className="lobby">
      {s.save.pass ? (
        <div className="paper">
          <h2>Who’s playing?</h2>
          <p>Enter 3 or 4 names in clockwise order. Shoal covers the cards between players.</p>
          {v.players.length < 4 && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                s.add(name)
                if (!s.error) set('')
              }}
            >
              <label>
                Next player
                <input
                  value={name}
                  maxLength={20}
                  placeholder="Nickname"
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              <button className="wide" disabled={!name.trim()}>
                <Plus />
                Add player
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="paper">
          <Invite code={v.code} />
        </div>
      )}
      <div className="paper">
        <h2>
          At the table <small>{v.players.length} / 4</small>
        </h2>
        {v.players.map((p, i) => (
          <div className="line" key={p.name}>
            <Flag i={i} />
            <strong>{p.name}</strong>
            {i === v.seat ? ' · you' : ''}
            <small>{i === 0 ? 'Host' : colors[i]}</small>
            {v.seat === 0 && i !== 0 && (
              <button
                className="icon"
                aria-label={'Remove ' + p.name}
                onClick={() => s.send({ type: 'remove', who: i })}
              >
                <X size={17} />
              </button>
            )}
          </div>
        ))}
        <p>Join clockwise from the host. Match each seat to a physical color at the table.</p>
        {v.seat === 0 ? (
          <button
            className="primary wide"
            disabled={v.players.length < 3}
            onClick={() => s.send({ type: 'start' })}
          >
            {v.players.length < 3
              ? 'Waiting for ' + (3 - v.players.length) + ' more'
              : 'Start setup'}
            <ArrowRight />
          </button>
        ) : (
          <p>Waiting for the host to start.</p>
        )}
        {!s.save.pass && (
          <small>Keep the host’s screen open. Use the same Wi-Fi if a phone can’t connect.</small>
        )}
      </div>
    </div>
  )
}
function Summary({ a }: { a: number[] }) {
  return (
    <>
      {a
        .map((n, i) => (n ? n + ' ' + goods[i].toLowerCase() : ''))
        .filter(Boolean)
        .join(' · ') || 'None'}
    </>
  )
}
function Count({
  a,
  label,
  set,
  max = empty().fill(19),
}: {
  a: number[]
  label: string
  set: (a: number[]) => void
  max?: number[]
}) {
  return (
    <div className="counter">
      <b>{label}</b>
      <div className="five">
        {goods.map((g, i) => {
          const Icon = symbols[i]
          return (
            <div key={g} className={'good g' + i}>
              <button
                aria-label={'Add ' + g + ' · ' + label}
                disabled={a[i] >= max[i]}
                onClick={() => set(a.map((x, j) => (i === j ? x + 1 : x)))}
              >
                <Icon size={20} />
                {g}
                <strong>{a[i]}</strong>
                <Plus size={16} />
              </button>
              <button
                aria-label={'Remove ' + g + ' · ' + label}
                disabled={!a[i]}
                onClick={() => set(a.map((x, j) => (i === j ? x - 1 : x)))}
              >
                <Minus size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
function Deal({ s, v }: { s: Session; v: View }) {
  const [rows, set] = useState(v.players.map(() => empty()))
  const setup = v.phase === 'setup'
  return (
    <>
      <h2>{setup ? 'Starting hands' : 'Who collects?'}</h2>
      <p>
        {setup
          ? 'Place two settlements and roads each, going clockwise then back. Count the land around each second settlement.'
          : 'Look at every ' +
            total(v.dice) +
            ' on the board. Give one per settlement, two per city. Skip the blocked hex.'}
      </p>
      {v.players.map((p, i) => (
        <Count
          key={i}
          label={p.name}
          a={rows[i]}
          set={(a) => set(rows.map((r, j) => (i === j ? a : r)))}
        />
      ))}
      <button className="wide primary" onClick={() => s.send({ type: 'deal', rows })}>
        {rows.some((a) => total(a))
          ? 'Deal ' + total(rows.map(total)) + ' cards'
          : 'Nobody collects'}
        <ArrowRight />
      </button>
    </>
  )
}
function Trade({ s, v }: { s: Session; v: View }) {
  const [who, pick] = useState(-1),
    [give, set] = useState(empty),
    [get, take] = useState(empty)
  return (
    <>
      <h3>Trade with</h3>
      <div className="row wrap">
        {['Bank', ...v.players.map((p) => p.name)].map(
          (n, i) =>
            i - 1 !== v.seat && (
              <button key={i} aria-pressed={i - 1 === who} onClick={() => pick(i - 1)}>
                {n}
              </button>
            ),
        )}
      </div>
      <p>
        {who === -1
          ? 'Give four alike, three at a generic harbor or two at the matching harbor. Take one.'
          : 'Agree on the trade aloud, then send it for approval.'}
      </p>
      <Count label="You give" a={give} set={set} max={v.players[v.seat].hand} />
      <Count label="You get" a={get} set={take} max={who === -1 ? v.bank : undefined} />
      <button
        className="primary wide"
        disabled={!total(give) || !total(get)}
        onClick={() => s.send({ type: who === -1 ? 'port' : 'offer', who, give, get })}
      >
        {who === -1 ? 'Trade with bank' : 'Send offer'}
      </button>
    </>
  )
}
function Cards({ s, v }: { s: Session; v: View }) {
  const p = v.players[v.seat]
  const [get, take] = useState(empty),
    [who, set] = useState(0)
  return (
    <>
      <h3>Development · {v.remaining} left</h3>
      {!p.backs && (
        <p>Buy a card under Build. New cards wait one turn. Hidden points count right away.</p>
      )}
      {cards.map(
        (name, i) =>
          p.dev[i] + p.fresh[i] > 0 && (
            <div className="dev" key={i}>
              <strong>
                {name} × {p.dev[i] + p.fresh[i]}
              </strong>
              <p>{notes[i]}</p>
              {i !== 4 &&
                (p.dev[i] &&
                !v.played &&
                v.turn === v.seat &&
                ['roll', 'play'].includes(v.phase) &&
                !v.offer ? (
                  <>
                    {i === 2 && <Count label="Take from bank" a={get} set={take} max={v.bank} />}
                    {i === 3 && (
                      <select
                        aria-label="Take all of"
                        value={who}
                        onChange={(e) => set(+e.target.value)}
                      >
                        {goods.map((g, j) => (
                          <option key={g} value={j}>
                            {g}
                          </option>
                        ))}
                      </select>
                    )}
                    <button onClick={() => s.send({ type: 'use', item: i, get, who })}>
                      Play {name}
                    </button>
                  </>
                ) : (
                  <small>Available on your next turn</small>
                ))}
            </div>
          ),
      )}
    </>
  )
}
function Dice({ a }: { a: number[] }) {
  return (
    <div className="dice" aria-label={'Rolled ' + a.join(' and ')}>
      {a.map((n, i) => (
        <span key={i}>
          {[...'123456789'].map((j) => (
            <i
              key={j}
              className={
                ['', '5', '37', '357', '1379', '13579', '134679'][n].includes(j) ? 'pip' : ''
              }
            />
          ))}
        </span>
      ))}
      <b>{total(a)}</b>
    </div>
  )
}
function Actions({ s, v }: { s: Session; v: View }) {
  const { phase, players, seat, turn, offer } = v,
    p = players[seat],
    active = players[turn],
    mine = seat === turn
  const [give, set] = useState(empty),
    [tab, pick] = useState('Build')
  if (phase === 'won')
    return (
      <div className="invite">
        <Trophy size={50} />
        <h2>{active.name} wins!</h2>
        <p>{active.score} points including hidden cards. Open the menu to start another game.</p>
      </div>
    )
  if (offer)
    return (
      <>
        <h2>Trade offer</h2>
        <p>
          {active.name} gives <Summary a={offer.give} /> to {players[offer.to].name} for{' '}
          <Summary a={offer.get} />.
        </p>
        {mine ? (
          <button onClick={() => s.send({ type: 'cancel' })}>Cancel offer</button>
        ) : offer.to === seat ? (
          <div className="row">
            <button onClick={() => s.send({ type: 'decline' })}>Decline</button>
            <button
              className="primary"
              disabled={!covers(p.hand, offer.get)}
              onClick={() => s.send({ type: 'accept' })}
            >
              Accept
            </button>
          </div>
        ) : (
          <p>Waiting for their answer.</p>
        )}
      </>
    )
  if (phase === 'discard')
    return p.owed ? (
      <>
        <h2>Rolled a seven</h2>
        <Count a={give} set={set} max={p.hand} label={'Return ' + p.owed + ' cards'} />
        <button
          className="wide primary"
          disabled={total(give) !== p.owed}
          onClick={() => s.send({ type: 'discard', give })}
        >
          Return to bank
        </button>
      </>
    ) : (
      <p>
        Waiting for{' '}
        {players
          .filter((x) => x.owed)
          .map((x) => x.name)
          .join(', ')}{' '}
        to discard.
      </p>
    )
  if (!mine)
    return (
      <>
        <h2>{active.name}’s turn</h2>
        <p>
          {
            (
              {
                roll: 'Waiting for the roll.',
                setup:
                  'Place your two settlements and roads. Tell the host your starting resources.',
                produce: 'Tell the roller which resources you earned.',
                rob: 'The robber is moving.',
                play: 'You can negotiate a trade with the active player.',
              } as Record<string, string>
            )[phase]
          }
        </p>
        <Cards v={v} s={s} />
      </>
    )
  if (phase === 'setup' || phase === 'produce') return <Deal s={s} v={v} />
  if (phase === 'rob')
    return (
      <>
        <h2>Move the robber</h2>
        <p>
          Choose another land hex on the board. Take a random resource from one player touching it.
        </p>
        {players.map(
          (x, i) =>
            i !== seat &&
            x.count > 0 && (
              <button className="wide" key={i} onClick={() => s.send({ type: 'rob', who: i })}>
                Take from {x.name}
              </button>
            ),
        )}
        <button className="wide" onClick={() => s.send({ type: 'rob', who: -1 })}>
          No eligible neighbor
        </button>
      </>
    )
  if (phase === 'roll')
    return (
      <>
        <h2>Your turn, {p.name}</h2>
        <p>Roll for everyone, then check the board.</p>
        <button className="primary wide roll" onClick={() => s.send({ type: 'roll' })}>
          <Dices />
          Roll dice
        </button>
        {p.backs > 0 && <Cards s={s} v={v} />}
      </>
    )
  return (
    <>
      <div className="row tabs">
        {(
          [
            ['Build', House],
            ['Trade', HandCoins],
            ['Cards', Layers],
          ] as const
        ).map(([label, Icon]) => (
          <button key={label} aria-pressed={tab === label} onClick={() => pick(label)}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {tab === 'Trade' ? (
        <Trade s={s} v={v} />
      ) : tab === 'Cards' ? (
        <Cards s={s} v={v} />
      ) : (
        <>
          <p>Check placement first. Tap to pay, then place your piece.</p>
          {(Object.keys(costs) as (keyof typeof costs)[]).map((b, i) => {
            const allowed = [
                p.roads < 15,
                p.towns < 5,
                p.towns > 0 && p.cities < 4,
                v.remaining > 0,
              ][i],
              Icon = [Route, House, Star, Layers][i]
            return (
              <button
                className="purchase wide"
                key={b}
                disabled={!allowed || !covers(p.hand, costs[b])}
                onClick={() => {
                  s.send({ type: 'buy', build: b })
                  if (b === 'Development') pick('Cards')
                }}
              >
                <Icon />
                <span>
                  <strong>{b}</strong>
                  <small>
                    <Summary a={costs[b]} />
                  </small>
                </span>
                <Plus size={18} />
              </button>
            )
          })}
        </>
      )}
      <button className="wide end" onClick={() => s.send({ type: 'end' })}>
        End turn · {players[(turn + 1) % players.length].name} next <ArrowRight />
      </button>
    </>
  )
}
function Game({ s, v }: { s: Session; v: View }) {
  const p = v.players[v.seat]
  return (
    <div className="game">
      <div className="turn">
        <div>
          <small>
            ROUND {v.round} ·{' '}
            {v.phase === 'won'
              ? 'FINAL SCORE'
              : v.turn === v.seat
                ? 'YOUR TURN'
                : v.players[v.turn].name + '’s turn'}
          </small>
          <div className="row">
            <Flag i={v.seat} />
            <strong>{p.name}</strong> · {p.score} / 10
          </div>
        </div>
        {v.dice.length ? <Dice a={v.dice} /> : <Dices size={38} />}
      </div>
      <div className="maincol">
        <section className="paper hand">
          <div className="row between">
            <b>Your hand · {p.count}</b>
            <button
              className="link"
              onClick={() => {
                s.hidden = true
                s.update()
              }}
            >
              <EyeOff /> Hide
            </button>
          </div>
          <div className="five">
            {goods.map((g, i) => {
              const Icon = symbols[i]
              return (
                <div className={'good g' + i} key={i}>
                  <Icon />
                  {g}
                  <strong>{p.hand[i]}</strong>
                </div>
              )
            })}
          </div>
          <small>
            {p.backs} development · {p.score - p.points} hidden points
          </small>
        </section>
        <section className="paper actions">
          <Actions s={s} v={v} key={v.turn + '-' + v.phase + '-' + v.seat} />
        </section>
      </div>
      <aside>
        <section className="paper">
          <h3>Scoreboard</h3>
          {v.players.map((x, i) => (
            <div className="line" key={i}>
              <Flag i={i} />
              <div>
                <b>
                  {x.name}
                  {i === v.turn ? ' •' : ''}
                </b>
                <small>
                  {x.count} resources · {x.backs} dev · {x.knights} knights
                </small>
              </div>
              {v.road === i && <Route aria-label="Longest road" />}
              {v.army === i && <Shield aria-label="Largest army" />}
              <strong>{v.phase === 'won' ? x.score : x.points}</strong>
            </div>
          ))}
          {(v.seat === 0 || s.save.pass) && !v.offer && ['roll', 'play'].includes(v.phase) && (
            <label>
              Longest road · 5+ connected
              <select
                value={v.road}
                onChange={(e) => {
                  try {
                    s.apply(0, { type: 'road', who: +e.target.value })
                  } catch (e) {
                    s.fail(e)
                  }
                }}
              >
                <option value={-1}>Unclaimed</option>
                {v.players.map((x, i) => (
                  <option key={i} value={i} disabled={x.roads < 5}>
                    {x.name} · {x.roads} built
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>
        <section className="paper">
          <h3>Bank · {v.remaining} development</h3>
          <p>
            <Summary a={v.bank} />
          </p>
          <details>
            <summary>Recent moves</summary>
            {v.log.map((msg, i) => (
              <p key={i}>{msg}</p>
            ))}
          </details>
        </section>
      </aside>
    </div>
  )
}
export function App() {
  const [, draw] = useReducer((x) => x + 1, 0),
    [s, select] = useState<Session>(),
    [sheet, show] = useState('')
  const v = s?.v
  function start(save: Save) {
    const session = new Session(save, draw)
    select(session)
    session.start()
    history.replaceState(null, '', location.pathname)
  }
  function leave(clear = false) {
    s?.stop()
    if (clear) forget()
    show('')
    select(undefined)
  }
  useEffect(() => {
    if (!s || s.save.pass || !s.save.table || !navigator.wakeLock) return
    let lock: WakeLockSentinel | undefined,
      cancel = false
    const hold = async () => {
      if (!document.hidden) {
        try {
          lock = await navigator.wakeLock.request('screen')
          if (cancel) lock.release()
        } catch {}
      }
    }
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      cancel = true
      document.removeEventListener('visibilitychange', hold)
      lock?.release()
    }
  }, [s, s?.save.pass])
  const offline = s?.status === 'Disconnected'
  return (
    <>
      {!s ? (
        <Home start={start} guide={() => show('guide')} />
      ) : (
        <main className="table">
          <header>
            <Mark />
            <div className="row">
              <button className="link" aria-label="How to play" onClick={() => show('guide')}>
                <BookOpen />
              </button>
              <button className="icon" aria-label="Table menu" onClick={() => show('options')}>
                <Menu />
              </button>
            </div>
          </header>
          {s.error && (
            <div className="error" role="alert">
              {s.error}
              <button
                className="icon"
                onClick={() => {
                  s.error = ''
                  draw()
                }}
                aria-label="Dismiss"
              >
                <X />
              </button>
            </div>
          )}
          {(offline || !v || s.status === 'Connecting…') && (
            <section className="paper connect">
              <b>
                {s.status} · {s.save.code}
              </b>
              {offline && (
                <>
                  <p>Keep the host screen open and try the same Wi-Fi.</p>
                  <button onClick={() => s.start()}>Reconnect</button>{' '}
                  <button onClick={() => leave()}>Home</button>
                </>
              )}
            </section>
          )}
          {v && (
            <fieldset disabled={s.pending || (!s.save.table && s.status !== 'Connected')}>
              {s.hidden ? (
                <div className="paper cover">
                  <EyeOff size={40} />
                  <h2>
                    {s.save.pass ? 'Pass to ' : ''}
                    {v.players[v.seat].name}
                  </h2>
                  <p>Only this player should see the next screen.</p>
                  <button
                    className="primary"
                    onClick={() => {
                      s.hidden = false
                      draw()
                    }}
                  >
                    Show my hand
                  </button>
                </div>
              ) : v.phase === 'lobby' ? (
                <Lobby s={s} v={v} />
              ) : (
                <Game s={s} v={v} />
              )}
            </fieldset>
          )}
        </main>
      )}
      {sheet && (
        <Sheet close={() => show('')}>
          {sheet === 'guide' ? (
            <Guide />
          ) : (
            s && (
              <div className="options">
                <h2>Table menu</h2>
                <p>
                  {s.status} · {s.save.code}
                </p>
                {!s.save.pass && v?.phase !== 'lobby' && <Invite code={s.save.code} />}
                {!s.save.pass && (
                  <button
                    className="wide"
                    onClick={() => {
                      show('')
                      s.start()
                    }}
                  >
                    Reconnect
                  </button>
                )}
                {s.save.table && !s.save.pass && (
                  <button
                    className="wide"
                    onClick={() => {
                      if (confirm('Disconnect other phones and finish on this one?')) {
                        s.save.pass = true
                        show('')
                        s.start()
                      }
                    }}
                  >
                    <Smartphone />
                    Switch to one phone
                  </button>
                )}
                {s.save.previous && (
                  <button
                    className="wide"
                    onClick={() => {
                      s.undo()
                      show('')
                    }}
                  >
                    <RotateCcw />
                    Undo last move
                  </button>
                )}
                <button className="wide" onClick={() => leave()}>
                  Save and go home
                </button>
                <button
                  className="wide danger"
                  onClick={() => {
                    if (confirm('Erase this seat and progress on this device?')) leave(true)
                  }}
                >
                  Forget this table
                </button>
                <p>
                  One table is saved in this browser. The host holds the full deck and every hand.
                  Use nicknames and play with people you trust.
                </p>
              </div>
            )
          )}
        </Sheet>
      )}
    </>
  )
}
