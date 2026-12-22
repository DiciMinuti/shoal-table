import { test, expect, type Page } from '@playwright/test'
import { decide } from '../src/bay/bot'
import { encode } from '../src/bay/save'
import { advance, seat, startBay, winners, type Action } from '../src/bay/engine'
import { bearing, goods } from '../src/bay/map'

async function open(page: Page, seed: number) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#guide')
  await page.evaluate((seed) => {
    localStorage.setItem('cc.bay.v1', JSON.stringify({ seed, moves: [] }))
    localStorage.setItem('cc2.nickname', 'Alicia')
  }, seed)
  await page.getByRole('button', { name: 'Practicar con bots' }).click()
  await expect(page.locator('.captains button')).toHaveCount(4)
  await expect(page.locator('.isle')).toHaveCount(24)
}
const cards = {
  wind: 'Viento a favor',
  watch: 'Vigía',
  harvest: 'Cosecha',
  supplies: 'Suministros',
}
const select = (page: Page, i: number) => page.locator('.isle-button').nth(i).click()

async function play(page: Page, a: Action) {
  const modal = page.locator('dialog')
  const tools = page.locator('.bay-buttons')
  switch (a[0]) {
    case 'roll':
      await page.locator('.dice-tool').click()
      break
    case 'end':
      await tools.getByText('Terminar turno').click()
      break
    case 'storm':
    case 'sail':
      await select(page, a[1])
      await modal
        .getByText(a[0] === 'storm' ? /Mover tormenta/ : /Navegar/)
        .first()
        .click()
      break
    case 'play':
      await page.locator('.bay-hand').getByRole('button', { name: cards[a[1]] }).click()
      if (a[1] === 'watch') {
        await modal.getByText('Elegir isla').click()
        await select(page, a[2])
        await modal
          .getByText(/Mover tormenta/)
          .first()
          .click()
      } else if (a[1] === 'harvest') {
        await modal.locator('.harvest-picks button').nth(goods.indexOf(a[2])).click()
      } else await modal.getByText('Jugar carta').click()
      break
    case 'buy':
      await page.locator('.bay-deck').click()
      await modal.locator('.bay-order').click()
      await expect(page.locator('.bay-inspect')).toBeVisible()
      await page.locator('.bay-inspect .close').click()
      break
    case 'port':
    case 'light':
    case 'deliver': {
      await tools.getByText('Obras').click()
      const options = modal.locator('button.bay-order:enabled')
      if (a[0] === 'deliver') await options.filter({ hasText: '+3' }).click()
      else
        await options
          .filter({ hasText: a[0] === 'port' ? 'Construir puerto' : 'Faro en ' + bearing(a[1]) })
          .click()
      break
    }
    case 'trade':
      await tools.getByText('Cambiar').click()
      await modal.locator('.trade-picks').first().locator('button').nth(goods.indexOf(a[2])).click()
      await modal.locator('.trade-picks').last().locator('button').nth(goods.indexOf(a[1])).click()
      await modal
        .locator('.bay-offers button')
        .filter({ hasText: a[3] === -1 ? 'Reserva' : ['', 'Vera', 'Nico', 'Alba'][a[3]] })
        .click()
      break
  }
}

test('Play a whole victory through the visible UI against three independent captains, resume and rematch', async ({
  page,
}) => {
  test.setTimeout(95000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  let game = startBay(7)
  await open(page, game.seed)
  await page.getByRole('button', { name: 'Acelerar bots' }).click()
  const saved = () => page.evaluate(() => localStorage.getItem('cc.bay.v1'))
  while (game.phase !== 'over') {
    expect(seat(game)).toBe(0)
    const action = decide(game)
    await play(page, action)
    game = advance(game, action)
    while (seat(game) !== 0 && game.phase !== 'over') game = advance(game, decide(game))
    await expect.poll(saved, { timeout: 8500, intervals: [50, 120, 240] }).toEqual(encode(game))
  }
  expect(winners(game)).toEqual([0])
  await expect(page.getByText('¡Has ganado!')).toBeVisible()
  await page.reload()
  await expect(page.getByText('¡Has ganado!')).toBeVisible()
  await page.getByRole('button', { name: 'Jugar otra vez' }).click()
  await expect(page.locator('.bay-turn')).toContainText('Tu turno')
  expect(JSON.parse((await saved())!).moves).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('cc2.nickname'))).toEqual('Alicia')
  expect(await page.evaluate(() => localStorage.getItem('cc2.recent'))).toBeNull()
  expect(errors).toEqual([])
})

test('Storm, hint, closing an inspection without spending, language and safe return from the guide', async ({
  page,
}) => {
  await open(page, 1)
  await play(page, ['roll'])
  await expect(page.locator('.bay-turn')).toContainText('Mueve la tormenta')
  await expect(page.locator('.squall')).toBeHidden()
  await expect(page.getByText('Terminar turno')).toBeDisabled()
  await page.getByRole('button', { name: 'Pista' }).click()
  await expect(page.locator('.map-pin')).toHaveCount(1)
  await select(page, 10)
  await expect(page.locator('dialog')).toContainText('Elige otra isla')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('.bay-turn')).toContainText('Mueve la tormenta')
  await expect(page.locator('.squall')).toBeHidden()
  await play(page, ['storm', 0])
  await expect(page.locator('.weather')).toHaveCount(1)
  await expect(page.locator('.available')).toHaveCount(3)
  await page.locator('.bay-deck').click()
  await page.locator('dialog .close').click()
  await expect(page.locator('.bay-deck b')).toHaveText('20')
  await page.getByRole('button', { name: 'Menú de partida' }).click()
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('button', { name: 'New game' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByText('Practice with bots').click()
  await expect(page.locator('.weather')).toHaveCount(1)
  await expect(page.getByText('End turn')).toBeEnabled()
  await page.getByRole('button', { name: 'Practice rules' }).click()
  await expect(page.locator('dialog')).toContainText('original practice game')
})

test('Rolling locks the interface, animates only once, and reveals the storm without reduced motion', async ({
  page,
}) => {
  await open(page, 1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('.dice-tool').click()
  await expect(page.locator('.dice-tool')).toBeDisabled()
  await expect(page.locator('.squall')).toBeVisible()
  await expect(page.locator('.bay-map .available')).toHaveCount(22)
  await expect(page.locator('.bay-tools .result')).toHaveText('7 · Tormenta')
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('cc.bay.v1')))!).moves).toEqual(
    [['roll']],
  )
})
test('Chart, hand, cargo and controls fit together from a small phone to a wide desktop', async ({
  page,
}) => {
  await open(page, 9)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
    [980, 700],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    // WebKit can update the viewport and dynamic CSS units on separate frames.
    const measure = () =>
      page.evaluate(() => {
        const rect = (css: string) => document.querySelector(css)!.getBoundingClientRect()
        const tools = rect('.bay-tools'),
          hand = rect('.bay-hand'),
          goods = rect('.bay-hold'),
          map = rect('.bay-map')
        return {
          viewport: [innerWidth, innerHeight],
          board: [Math.round(rect('.bay').width), Math.round(rect('.bay').height)],
          fits:
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.documentElement.scrollHeight <= innerHeight + 1,
          clear:
            Math.min(hand.right, tools.right) <= Math.max(hand.left, tools.left) + 1 ||
            hand.top >= tools.bottom - 1,
          buttons:
            rect('.bay-buttons').bottom <= innerHeight + 1 &&
            goods.bottom <= rect('.bay-buttons').top + 1,
          tiles: Array.from(document.querySelectorAll('.isle-button')).every((node) => {
            const r = node.getBoundingClientRect()
            return (
              r.left >= map.left - 1 &&
              r.right <= map.right + 1 &&
              r.width > 39 &&
              r.top >= map.top - 1 &&
              r.bottom <= map.bottom + 1
            )
          }),
        }
      })
    await expect.poll(measure, { message: width + 'x' + height }).toEqual({
      viewport: [width, height],
      board: [width, height],
      fits: true,
      clear: true,
      buttons: true,
      tiles: true,
    })
  }
  await play(page, ['roll'])
  await play(page, ['play', 'harvest', 'ore'])
  await expect(page.locator('.bay-hold>div').last().locator('b')).toHaveText('3')
})
