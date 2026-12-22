import { test, expect, type Page } from '@playwright/test'
import { host } from '../src/game/rooms'
import { join, move, newKey } from '../src/table'

async function stackedHand(page: Page) {
  const player = host('Diego')
  const table = player.table!
  join(table, 'Ana', newKey())
  join(table, 'Leo', newKey())
  let game = move(table, 0, { type: 'start', first: 0 })
  game = move(game, 0, { type: 'roll' }, () => 3)
  for (let i = 0; i < 25; i++) game = move(game, 0, { type: 'buy' })
  player.table = game
  await page.goto('/')
  await page.evaluate((id) => localStorage.setItem('cc2.' + id.code, JSON.stringify(id)), player)
  await page.goto('/#mesa/' + player.code)
  await expect(page.locator('.held')).toHaveCount(5)
  await expect(page.locator('.deck-tool')).toBeDisabled()
}

async function checkCard(page: Page) {
  const active = page.locator('.card-inspector')
  await expect(active).toBeVisible()
  await active.locator('img').evaluate((img: HTMLImageElement) => img.decode())
  const measurements = await active.evaluate(async (el) => {
    await document.fonts.ready
    const get = (selector: string) => el.querySelector<HTMLElement>(selector)!
    const card = get('.card-face')
    const description = get('.print-text')
    const plate = get('.picture')
    const heading = get('.card-name')
    const body = description.lastElementChild as HTMLElement
    const bottom = get('.medal')?.offsetTop || card.offsetHeight
    const top = (description.firstElementChild as HTMLElement).offsetTop
    const caption = description.offsetTop + top
    const last = description.offsetTop + body.offsetTop + body.offsetHeight
    return {
      art: get('img').getAttribute('src'),
      ratio: card.offsetWidth / card.offsetHeight,
      overlap: caption < plate.offsetTop + plate.offsetHeight - 1 || last > bottom + 1,
      clipped:
        heading.scrollWidth > heading.clientWidth + 1 ||
        body.scrollWidth > description.clientWidth + 2,
      hidden: el.scrollHeight > el.clientHeight + 1,
    }
  })
  expect(measurements.ratio).toBeCloseTo(56 / 87, 2)
  expect(measurements, JSON.stringify(measurements)).toMatchObject({
    overlap: false,
    clipped: false,
    hidden: false,
  })
  return measurements.art
}

for (const en of [false, true]) {
  test(
    'All nine faces fit on a small screen in ' + (en ? 'English' : 'Spanish'),
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 320, height: 568 })
      if (en) await page.addInitScript(() => localStorage.setItem('cc.language', 'en'))
      await stackedHand(page)
      const files = new Set()
      for (const name of ['knight', 'plenty', 'roads', 'monopoly', 'point']) {
        const card = page.locator('.held:has(.face-' + name + ')')
        await card.click()
        files.add(await checkCard(page))
        if (name === 'point') {
          const next = page.getByRole('button', { name: en ? 'Next card' : 'Carta siguiente' })
          for (let i = 0; i < 4; i++) {
            await next.click()
            files.add(await checkCard(page))
          }
        }
        await page.getByRole('button', { name: en ? 'Back to hand' : 'Volver a mi mano' }).click()
      }
      expect(files.size).toBe(9)
      await expect(page.locator('.sheet')).toHaveCount(0)
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [844, 390],
        [1440, 900],
      ]) {
        await page.setViewportSize({ width, height })
        await page.mouse.move(1, 1)
        const visible = await page.locator('.held').evaluateAll((els) =>
          els.every((el) => {
            const rect = el.getBoundingClientRect()
            return (
              rect.left >= -1 &&
              rect.right <= innerWidth + 1 &&
              rect.bottom <= document.querySelector('.foot')!.getBoundingClientRect().top + 1
            )
          }),
        )
        expect(visible, width + ' × ' + height).toBe(true)
      }
    },
  )
}
