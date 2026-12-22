import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { renderToStaticMarkup } from 'react-dom/server'
import { Home } from '../src/components/Home'
import { preferred } from '../src/locale'
import {
  cleanCode,
  guest,
  host,
  makeCode,
  nicknames,
  permanent,
  printableCode,
  recall,
  remember,
  suggestName,
  validCode,
} from '../src/game/rooms'
import { Session } from '../src/session'
import type { Handlers, Connect, Pipe } from '../src/game/transport'
import { cleanName, newKey, type View } from '../src/table'
import { paint } from '../src/game/dice-paint'

test('Four peer menu options, in design order, with no preferred action', () => {
  const html = renderToStaticMarkup(<Home choose={() => {}} />)
  const dom = new JSDOM(html)
  const buttons = [...dom.window.document.querySelectorAll('nav button')]
  assert.deepEqual(
    buttons.map((b) => b.textContent),
    ['Cómo jugar', 'Crear mesa permanente', 'Crear mesa temporal', 'Unirme a una mesa'],
  )
  assert.equal(new Set(buttons.map((b) => b.className)).size, 1)
  dom.window.close()
})
test('Explicit choice precedes ordered browser language preferences', () => {
  assert.equal(preferred(null, ['es-MX']), 'es')
  assert.equal(preferred('en', ['es-ES']), 'en')
  assert.equal(preferred(null, ['fr', 'es-AR', 'en']), 'es')
  assert.equal(preferred(null, ['en-AU', 'es-ES']), 'en')
  assert.equal(preferred('es', ['de']), 'es')
})
test('Permanent codes are generated without creating a host, seat or stored table', () => {
  const dom = new JSDOM('', { url: 'https://test.invalid/' })
  const store = dom.window.localStorage
  Object.assign(globalThis, { localStorage: store })
  for (const permanentRoom of [true, false]) {
    const code = makeCode(permanentRoom)
    assert.equal(permanent(code), permanentRoom)
    assert.ok(validCode(code))
    assert.equal(cleanCode(printableCode(code).toLowerCase()), code)
    assert.equal(store.length, 0)
  }
  for (const value of ['ABC', '012345', 'ABCDEFG', 'ABCDEFGZ4', '145XFA', 'A/O=GG']) {
    assert.ok(!validCode(value))
    assert.throws(() => guest(value, 'Paz'))
  }
  const saved = host('Luis')
  remember(saved)
  assert.deepEqual(recall(), saved)
  store.clear()
  dom.window.close()
  Reflect.deleteProperty(globalThis, 'localStorage')
})
test('Names migrate from real choices, skip legacy placeholders and survive older room updates', () => {
  const dom = new JSDOM('', { url: 'https://test.invalid/' })
  const store = dom.window.localStorage
  Object.assign(globalThis, { localStorage: store })
  try {
    for (const lang of ['es', 'en'] as const) {
      const names = nicknames[lang].map(cleanName)
      assert.equal(new Set(names).size, 12)
      for (const old of ['', 'Host', 'Anfitrión', ' '.repeat(40)]) {
        store.setItem('cc2.name', old)
        assert.ok(names.includes(suggestName(lang)))
        assert.equal(store.getItem('cc2.nickname'), null)
      }
    }
    store.setItem('cc2.name', 'Isa')
    assert.equal(suggestName('es'), 'Isa')
    const first = host('Isa')
    remember(first)
    const second = guest(makeCode(true), 'Host')
    remember(second)
    assert.equal(suggestName('en'), 'Host')
    second.name = 'Don Sietes'
    remember(second)
    remember(first)
    assert.equal(suggestName('en'), 'Don Sietes')
    assert.notEqual(suggestName('es', 'DON SIETES'), 'Don Sietes')
  } finally {
    dom.window.close()
    Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
test('The actual front face of each die has the announced number of pips', () => {
  // The painter draws two axis-aligned shadows and then projected circular pips.
  // The face pointing towards the viewer has a much wider projected minor axis.
  for (let value = 1; value <= 6; value++) {
    const front: number[] = []
    const noop = () => {}
    const gradient = () => ({ addColorStop: noop })
    const ctx = {
      canvas: { width: 720, height: 504 },
      save: noop,
      restore: noop,
      translate: noop,
      scale: noop,
      createRadialGradient: gradient,
      createLinearGradient: gradient,
      fillRect: noop,
      clearRect: noop,
      lineTo: noop,
      beginPath: noop,
      closePath: noop,
      fill: noop,
      stroke: noop,
      ellipse: (_x: number, _y: number, major: number, minor: number) => {
        if (minor / major > 0.75) front.push(1)
      },
    }
    paint(ctx as unknown as CanvasRenderingContext2D, [value, value], 1)
    assert.equal(front.length, 2 * value)
  }
})
test('The host rejects stale moves, a forged seat and guest score changes', async () => {
  let handlers!: Handlers
  const load = async (): Promise<Connect> => (_code, _host, events) => {
    handlers = events
    events.ready()
    return () => {}
  }
  const save = host('A')
  const game = new Session(save, load)
  await game.start()
  let response!: { view: View; error: string }
  const first: Pipe = {
    send: (m) => {
      response = m as typeof response
    },
    close() {},
  }
  const second: Pipe = { send() {}, close() {} }
  handlers.data(first, { op: 'enter', name: 'B', key: newKey() })
  handlers.data(second, { op: 'enter', name: 'C', key: newKey() })
  game.send({ type: 'start', first: 0 })
  const fromGuest = (move: unknown) => ({
    op: 'move',
    move,
    version: response.view.version,
    game: response.view.id,
    seat: 0,
  })
  handlers.data(first, fromGuest({ type: 'scores', board: [2, 12, 2], road: null, finish: true }))
  assert.equal(response.error, 'host')
  handlers.data(first, fromGuest({ type: 'roll' }))
  assert.equal(response.error, 'wait')
  game.send({ type: 'roll' })
  game.send({ type: 'end' })
  const request = fromGuest({ type: 'roll' })
  handlers.data(first, request)
  assert.equal(response.view.phase, 'actions')
  handlers.data(first, request)
  assert.equal(response.error, 'stale')
  const purchase = fromGuest({ type: 'buy' })
  handlers.data(first, purchase)
  handlers.data(first, purchase)
  assert.equal(response.view.hand.length, 1)
  assert.equal(game.snapshot().v?.hand.length, 0)
  assert.equal(response.view.remaining, 24)
  assert.equal(response.error, 'stale')
  handlers.closed(first)
  assert.deepEqual(game.snapshot().online, [true, false, true])
  game.stop()
})
