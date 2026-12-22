import { test, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
import { readFile } from 'node:fs/promises'

function scan(buffer: Buffer) {
  const { data, width, height } = PNG.sync.read(buffer)
  return jsQR(new Uint8ClampedArray(data), width, height)?.data
}
for (const type of ['permanente', 'temporal']) {
  test('Invitación ' + type + ' en pantalla, archivo y portapapeles', async ({ page, browser }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined })
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (s: string) => sessionStorage.setItem('test-clipboard', s) },
      })
    })
    await page.goto('/')
    const title = 'Crear mesa ' + type
    await page.getByText(title).click()
    const url = page.url().replace('#qr/', '#mesa/')
    if (type === 'permanente') {
      await expect(page.locator('.seats')).toHaveCount(0)
      expect(await page.evaluate(() => localStorage.getItem('cc2.recent'))).toBeNull()
    }
    const code = url.split('/').pop()!
    expect(code).toHaveLength(type === 'temporal' ? 6 : 8)
    const qr = page.locator('.invite-qr')
    await qr.evaluate((img: HTMLImageElement) => img.decode())
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(scan(await qr.screenshot())).toBe(url)
    const download = page.waitForEvent('download')
    await page.getByText('Exportar QR').click()
    const exported = await download
    expect(exported.suggestedFilename()).toContain(code)
    expect(scan(await readFile(await exported.path()))).toBe(url)
    await page.getByText('Compartir enlace').click()
    await expect(page.getByText('Enlace copiado')).toBeVisible()
    expect(await page.evaluate(() => sessionStorage.getItem('test-clipboard'))).toBe(url)
    const guest = await browser.newPage({ locale: 'es-ES' })
    await guest.goto(url)
    await guest.getByLabel('Tu nombre').fill('Paz')
    await guest.getByRole('button', { name: 'Unirme' }).click()
    const permanent = type === 'permanente'
    const host = permanent ? guest : page
    const visitor = permanent ? page : guest
    if (permanent) {
      await expect(guest.getByText('Mostrar QR')).toBeVisible()
      await page.goto(url)
      await page.getByLabel('Tu nombre').fill('Leo')
      await page.getByRole('button', { name: 'Unirme' }).click()
    } else await host.getByText(/Ver mesa/).click()
    await expect(host.getByText(permanent ? 'Leo' : 'Paz', { exact: true })).toBeVisible()
    await host.getByRole('button', { name: 'Volver' }).click()
    await host.getByRole('button', { name: 'Cerrar la mesa', exact: true }).click()
    await expect(visitor.getByText('Mesa cerrada', { exact: true })).toBeVisible()
    if (permanent) {
      await guest.close()
      await page.reload()
      await page.getByRole('button', { name: 'Unirme' }).click()
      await expect(page.getByText('Mostrar QR')).toBeVisible()
      await page.getByText('Mostrar QR').click()
      expect(await page.locator('.qr-link').getAttribute('href')).toEqual(url)
    } else {
      await guest.close()
      await page.getByText(title).click()
      await expect(page.locator('.invite-qr')).toBeVisible()
      expect(page.url()).not.toBe(url)
    }
    expect(errors).toEqual([])
  })
}
