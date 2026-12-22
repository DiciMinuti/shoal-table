import { test, expect } from '@playwright/test'
import { guest, makeCode } from '../src/game/rooms'

test('One unranked menu, official PDF first and remembered language', async ({ page }) => {
  await page.goto('/')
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
  }
  await page.getByText('Cómo jugar').click()
  const content = page.locator('.simple')
  await expect(content.locator('.story-picture + p + .stack')).toHaveCount(1)
  const first = content.locator('.stack .btn').first()
  await expect(first).toHaveText('Reglamento oficial (PDF)')
  await expect(first).toHaveAttribute('href', /^https:\/\/devirinvestments.+\.pdf$/)
  await page.getByRole('button', { name: 'English' }).click()
  await page.reload()
  await expect(first).toHaveText('Official rules (PDF)')
  await expect(first).toHaveAttribute('href', /^https:\/\/www\.catan\.com.+\.pdf$/)
  await page.getByText('What to print').click()
  await expect(page.getByText('View MakerWorld collection')).toHaveAttribute(
    'href',
    'https://makerworld.com/en/collections/45253849-catan',
  )
  await page.getByText('Back', { exact: true }).click()
  await page.getByText('Back', { exact: true }).click()
  await expect(entries.first()).toHaveText('How to play')
  await page.getByText('Create permanent table').click()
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
  await phone.getByLabel('Your name').fill('Paz')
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
  await phone.close()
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
