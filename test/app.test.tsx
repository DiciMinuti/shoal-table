import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { App } from '../src/App.tsx'
import { saved } from '../src/session.ts'

test('home can render without a room or network', () => {
  Object.assign(globalThis, { location: { search: '' } })
  const html = renderToStaticMarkup(<App />)
  assert.match(html, /Host a table/)
  assert.match(html, /Join a table/)
  assert.match(html, /Share one phone/)
})
test('one phone can set up seats, deal, roll, end the turn and cover the hand', async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test' })
  const { window } = dom,
    { document, location, history, localStorage } = window
  Object.assign(globalThis, {
    window,
    document,
    location,
    history,
    localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  const { createRoot } = await import('react-dom/client')
  const root = createRoot(document.getElementById('root')!)
  const click = (label: string) =>
    act(async () => {
      const b = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent.includes(label) || b.getAttribute('aria-label') === label,
      )
      assert.ok(b, 'missing ' + label)
      assert.ok(!b.disabled)
      b.click()
    })
  const name = (value: string) =>
    act(async () => {
      const input = document.querySelector('input')!
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(
        input,
        value,
      )
      input.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
  await act(async () => root.render(<App />))
  await click('Share one phone')
  await name('Ada')
  await click('Create table')
  for (const n of ['Ivo', 'Bea']) {
    await name(n)
    await click('Add player')
  }
  await click('Start setup')
  await click('Add Lumber · Ada')
  await click('Add Brick · Ada')
  await click('Deal 2 cards')
  await click('Roll dice')
  if (saved()?.table?.phase === 'rob') await click('No eligible neighbor')
  else await click('Nobody collects')
  await click('Road')
  assert.equal(saved()?.table?.players[0].roads, 3)
  await click('End turn')
  assert.match(document.body.textContent, /Pass to Ivo/)
  assert.doesNotMatch(document.body.textContent, /Your hand/)
  await click('Show my hand')
  assert.match(document.body.textContent, /Your turn, Ivo/)
  await act(async () => root.unmount())
  dom.window.close()
})
