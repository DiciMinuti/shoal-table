import { test, expect } from '@playwright/test'
import { guest, makeCode, nicknames } from '../src/game/rooms'

test('One unranked menu, official PDF first and remembered language', async ({ page }) => {
  await page.goto('/')
  const wordmark = page.getByRole('heading', { name: 'CATAN COMPANION' })
  await expect(wordmark).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const entries = page.locator('nav .menu-row')
  await expect(entries).toHaveText([
    'Cómo jugar',
    'Crear mesa permanente',
    'Crear mesa temporal',
    'Unirme a una mesa',
  ])
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [768, 1024],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    const matches = await entries.evaluateAll((rows) => {
      const style = (row: Element) => {
        const css = getComputedStyle(row)
        const r = row.getBoundingClientRect()
        return [css.color, css.backgroundImage, css.fontSize, css.fontWeight, r.x, r.width].join(
          '/',
        )
      }
      return (
        new Set(rows.map(style)).size === 1 &&
        rows.every((r, i) => {
          const rect = r.getBoundingClientRect()
          return (
            rect.left >= 0 &&
            rect.right <= innerWidth &&
            rect.bottom <= innerHeight + 1 &&
            (!i || rect.top >= rows[i - 1].getBoundingClientRect().bottom)
          )
        })
      )
    })
    expect(matches, width + ' × ' + height).toBe(true)
    const heading = await wordmark.boundingBox()
    const menu = await entries.first().boundingBox()
    expect(heading!.y).toBeGreaterThan(0)
    expect(heading!.y + heading!.height).toBeLessThan(menu!.y)
    expect(heading!.x).toBeGreaterThanOrEqual(0)
    expect(heading!.x + heading!.width).toBeLessThanOrEqual(width)
  }
  await page.getByText('Cómo jugar').click()
  const content = page.locator('.simple')
  await expect(content.locator('.story-picture + p + .stack')).toHaveCount(1)
  const first = content.locator('.stack .btn').first()
  await expect(content.getByRole('button', { name: 'Volver' })).toBeVisible()
  await expect(content.locator('p')).toContainText(
    'cartas de desarrollo, los dados, los turnos y la puntuación',
  )
  await expect(content.locator('.stack .btn')).toHaveText([
    'Reglamento oficial del juego',
    'Turno de prueba',
    'Practicar con bots',
    'Imprimir tablero y recursos',
  ])
  await expect(first).toHaveAttribute('href', /^https:\/\/devirinvestments.+\.pdf$/)
  await page.getByRole('button', { name: 'English' }).click()
  await page.reload()
  await expect(content.locator('.stack .btn')).toHaveText([
    'Official game rules',
    'Practice turn',
    'Practice with bots',
    'Print board and resources',
  ])
  await expect(first).toHaveAttribute('href', /^https:\/\/www\.catan\.com.+\.pdf$/)
  await page.getByText('Print board and resources').click()
  await expect(page.getByText('View MakerWorld collection')).toHaveAttribute(
    'href',
    'https://makerworld.com/en/collections/45253849-catan',
  )
  await page.getByText('Back', { exact: true }).click()
  await page.getByText('Back', { exact: true }).click()
  await expect(entries.first()).toHaveText('How to play')
  await page.getByText('Create permanent table').click()
  await expect(content.getByRole('button', { name: 'Back' })).toBeVisible()
  await expect(page.locator('.invite button')).toHaveText(['Share link', 'Export QR'])
  await expect(page.locator('.lobby-people, .seats, input, select, hr')).toHaveCount(0)
})

test('Joining with a printed code in another language, then releasing the seat', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  await page.getByText('Crear mesa temporal').click()
  const code = await page.locator('.join-code').innerText()
  const phone = await browser.newPage({ locale: 'en-GB', viewport: { width: 320, height: 568 } })
  await phone.goto('/')
  await phone.getByText('Join a table').click()
  const suggestion = await phone.getByLabel('Your name').inputValue()
  expect(nicknames.en).toContain(suggestion)
  await phone.getByRole('button', { name: 'Español' }).click()
  expect(nicknames.es).toContain(await phone.getByLabel('Tu nombre').inputValue())
  await phone.getByRole('button', { name: 'English' }).click()
  await expect(phone.getByLabel('Your name')).toHaveValue(suggestion)
  await phone.getByLabel('Your name').fill('Paz')
  await phone.getByRole('button', { name: 'Español' }).click()
  await expect(phone.getByLabel('Tu nombre')).toHaveValue('Paz')
  await phone.getByRole('button', { name: 'English' }).click()
  await phone.getByLabel('Table code').fill('123')
  await phone.getByRole('button', { name: 'Join table' }).click()
  await expect(phone.getByRole('alert')).toContainText('6 or 8')
  await phone.getByLabel('Table code').fill(code.toLowerCase())
  await phone.getByRole('button', { name: 'Join table' }).click()
  await page.getByText(/Ver mesa/).click()
  await expect(page.locator('.lobby-people li')).toHaveCount(2)
  await phone.getByRole('button', { name: 'Back' }).click()
  await phone.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.locator('.lobby-people li')).toHaveCount(1)
  await phone.reload()
  await phone.getByText('Join a table').click()
  await expect(phone.getByLabel('Your name')).toHaveValue('Paz')
  await phone.close()
})

test('Hosts get a nickname, guests can resolve a collision and edited names persist', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('cc2.name', 'Host'))
  await page.getByText('Crear mesa temporal').click()
  const url = await page.locator('.qr-link').getAttribute('href')
  await page.waitForFunction(() => !!localStorage.getItem('cc2.nickname'))
  const name = await page.evaluate(() => localStorage.getItem('cc2.nickname')!)
  expect(nicknames.es).toContain(name)
  const visitor = await browser.newPage({ locale: 'es-ES' })
  await visitor.goto(url!)
  await visitor.getByLabel('Tu nombre').fill(name)
  await visitor.getByRole('button', { name: 'Unirme' }).click()
  await expect(visitor.getByRole('alert')).toContainText('en uso')
  const different = await visitor.getByLabel('Tu nombre').inputValue()
  expect(nicknames.es).toContain(different)
  expect(different).not.toBe(name)
  await visitor.getByRole('button', { name: 'Unirme' }).click()
  await page.getByText(/Ver mesa/).click()
  await expect(page.locator('.lobby-people li').first()).toContainText(name)
  await page.getByRole('button', { name: 'Cambiar mi nombre' }).click()
  await page.getByLabel('Nombre en la mesa').fill('Nuria')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(visitor.locator('.lobby-people li').first()).toContainText('Nuria')
  await page.getByRole('button', { name: 'Volver' }).click()
  await page.getByRole('button', { name: 'Cerrar la mesa', exact: true }).click()
  await page.reload()
  await page.getByText('Unirme a una mesa').click()
  await expect(page.getByLabel('Tu nombre')).toHaveValue('Nuria')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByLabel('Your name')).toHaveValue('Nuria')
  await visitor.close()
})

test('An absent former guest only reopens a permanent table after explicit confirmation', async ({
  page,
}) => {
  const id = guest(makeCode(true), 'Iria')
  await page.goto('/')
  await page.evaluate(
    (record) => localStorage.setItem('cc2.' + record.code, JSON.stringify(record)),
    id,
  )
  await page.goto('/#mesa/' + id.code)
  await expect(page.getByText('Abrir otra partida')).toBeVisible()
  await expect(page.locator('.lobby-people')).toHaveCount(0)
  await page.getByText('Abrir otra partida').click()
  await expect(page.locator('.lobby-people li')).toHaveCount(1)
  await expect(page.locator('.lobby-people')).toContainText('Iria')
  await page.getByText('Mostrar QR').click()
  await expect(page.locator('.qr-link')).toHaveAttribute('href', page.url())
})
