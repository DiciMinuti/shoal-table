import { test, expect, type Browser, type Page } from '@playwright/test'
import type { Identity } from '../src/game/rooms'

async function player(browser: Browser, link: string, name: string, width = 390, height = 844) {
  const page = await browser.newPage({
    locale: 'es-ES',
    viewport: { width, height },
    reducedMotion: 'reduce',
  })
  await page.goto(link)
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Unirme' }).click()
  await expect(page.locator('.lobby-people')).toBeVisible()
  return page
}
async function pay(p: Page) {
  await p.getByRole('button', { name: /Comprar carta/ }).click()
  await p.getByRole('button', { name: /Ya he pagado/ }).click()
  await expect(p.getByText('Volver a mi mano')).toBeVisible()
  await p.getByText('Volver a mi mano').click()
}
async function roll(p: Page) {
  await p.getByRole('button', { name: 'Tirar dados' }).click()
  await expect(p.locator('.dice-tool')).toHaveAttribute(
    'aria-label',
    /^[1-6] \+ [1-6] = (?:[2-9]|1[0-2])$/,
  )
  const pair = await p.locator('.dice-tool').getAttribute('aria-label')
  if (pair?.endsWith('= 7')) await p.getByRole('button', { name: 'Cerrar aviso' }).click()
  return pair
}
async function record(p: Page): Promise<Identity> {
  return p.evaluate(() => JSON.parse(localStorage['cc2.' + localStorage['cc2.recent']]))
}

test('Four screens, private hands, reconnection, score confirmation and rematch', async ({
  browser,
  page,
}) => {
  await page.goto('/')
  await page.getByText('Crear mesa permanente').click()
  const link = await page.locator('.qr-link').getAttribute('href')
  const a = await player(browser, link!, 'Alba', 1280, 720)
  const b = await player(browser, link!, 'Biel', 320, 568)
  const c = await player(browser, link!, 'Carla', 390, 844)
  const d = await player(browser, link!, 'David', 844, 390)
  const peers = [a, b, c, d]
  await expect(a.locator('.lobby-people li')).toHaveCount(4)
  await a.getByText('Empezar partida').click()
  await Promise.all(
    peers.map(async (p) => {
      await expect(p.locator('.people')).toBeVisible()
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(
        true,
      )
      await expect(p.locator('.deck-count')).toHaveText('25')
      await expect(p.locator('.held')).toHaveCount(0)
    }),
  )
  await expect(c.locator('.dice-tool')).toBeDisabled()
  const result = await roll(a)
  for (const p of peers)
    await expect(p.locator('.dice-tool')).toHaveAttribute('aria-label', result!)
  await pay(a)
  await expect(a.locator('.held')).toHaveCount(1)
  for (const p of [b, c, d]) {
    await expect(p.locator('.deck-count')).toHaveText('24')
    await expect(p.locator('.held')).toHaveCount(0)
    await expect(p.locator('.person').first()).toContainText('1 carta')
    expect(Object.keys(await record(p)).sort()).toEqual(['code', 'key', 'name'])
  }
  await a.getByText('Terminar turno').click()
  await expect(b.locator('h1')).toHaveText('Tu turno')
  await roll(b)
  await pay(b)
  const held = await b.locator('.card-name').innerText()
  await b.reload()
  await expect(b.locator('.card-name')).toHaveText(held)
  await expect(b.locator('.deck-count')).toHaveText('23')
  await a.reload()
  await expect(a.locator('.deck-count')).toHaveText('23')
  await expect(b.getByText('Terminar turno')).toBeEnabled({ timeout: 15000 })
  await a.locator('.person').nth(1).click()
  for (let n = 0; n < 6; n++) await a.getByRole('button', { name: 'Sumar a Biel' }).click()
  await a.getByLabel(/Ruta más larga/).selectOption('1')
  await a.getByText('Guardar puntos').click()
  await c.locator('.person').nth(1).click()
  await expect(c.locator('.score-list li').nth(1)).toContainText('10 pts')
  await expect(c.locator('select')).toHaveCount(0)
  await a.locator('.person').nth(1).click()
  await a.getByText('Terminar partida').click()
  await a.getByRole('button', { name: 'Confirmar victoria' }).click()
  for (const p of peers)
    await expect(p.getByRole('heading', { name: 'Victoria de Biel' })).toBeVisible()
  await a.getByText('Otra partida').click()
  await expect(a.locator('.lobby-people li')).toHaveCount(4)
  await a.getByText('Empezar partida').click()
  for (const p of peers) {
    await expect(p.locator('.held')).toHaveCount(0)
    await expect(p.locator('.deck-count')).toHaveText('25')
  }
  await Promise.all(peers.map((p) => p.close()))
})

test('Joining the same printed code concurrently never creates two rooms', async ({
  browser,
  page,
}) => {
  await page.goto('/')
  await page.getByText('Crear mesa permanente').click()
  const link = await page.locator('.qr-link').getAttribute('href')
  await page.goto('about:blank')
  const peers = await Promise.all(['One', 'Two', 'Three'].map((n) => player(browser, link!, n)))
  for (const p of peers) await expect(p.locator('.lobby-people li')).toHaveCount(3)
  expect((await Promise.all(peers.map(record))).filter((i) => !!i.table)).toHaveLength(1)
  await Promise.all(peers.map((p) => p.close()))
})

test('Practice starts isolated, allows a knight before the roll, and demonstrates 7', async ({
  page,
}) => {
  await page.goto('/#practice')
  await page.getByRole('button', { name: 'Caballero' }).click()
  await page.getByText('Jugar carta').click()
  await expect(page.getByText('Gran Ejército · +2 puntos')).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar aviso' }).click()
  await page.locator('.dice-tool').evaluate((el) => {
    const observer = new MutationObserver(() => {
      const previous = el.getAttribute('data-phases') || ''
      el.setAttribute('data-phases', previous + '|' + el.getAttribute('aria-label'))
    })
    observer.observe(el, { attributes: true, attributeFilter: ['aria-label'] })
  })
  await page.locator('.dice-tool').click()
  await expect(page.getByText('¡Un 7! Llega el ladrón')).toBeVisible()
  await expect(page.locator('.dice-tool')).toHaveAttribute('data-phases', '|Rodando…|4 + 3 = 7')
  await expect(page.locator('.dice-tool')).toHaveAttribute('aria-label', '4 + 3 = 7')
  await page.getByRole('button', { name: 'Cerrar aviso' }).click()
  await page.getByRole('button', { name: 'Invento', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Jugar carta' })).toHaveCount(0)
  await page.getByText('Volver a mi mano').click()
  await pay(page)
  await expect(page.locator('.deck-count')).toHaveText('16')
  await page.getByText('Terminar turno').click()
  await expect(page.getByText('Turno de Ana')).toBeVisible()
  await expect(page.getByText('Tu turno')).toBeVisible({ timeout: 8500 })
  expect(await page.evaluate(() => localStorage.getItem('cc2.recent'))).toBe(null)
})
