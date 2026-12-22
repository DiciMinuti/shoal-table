import { useMemo, useRef, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import QRCode from 'qrcode'
import emblem from '../art/mark.svg?raw'
import { permanent, printableCode, roomPath } from '../game/rooms'
import { useText } from '../locale'

// Preserve the four-module quiet zone at all sizes. Only the small sun covers
// modules. The grid carries a high level of Reed-Solomon error correction.
export function qrImage(link: string) {
  const grid = QRCode.create(link, { errorCorrectionLevel: 'H' }).modules
  const size = grid.size
  const span = size + 8
  const background = '#fff9e4'
  let blocks = ''
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!grid.get(y, x)) continue
      if (((x < 7 || x >= size - 7) && y < 7) || (x < 7 && y >= size - 7)) continue
      blocks += 'M' + x + ' ' + y + 'h1.015v1.015H' + x + 'Z'
    }
  const eyes = [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ]
    .map(
      ([x, y]) =>
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><rect width="7" height="7" rx="1" fill="#962417"/><rect x="1" y="1" width="5" height="5" rx=".45" fill="' +
        background +
        '"/><rect x="2" y="2" width="3" height="3" rx=".25" fill="#6f1920"/></g>',
    )
    .join('')
  const r = Math.min(size * 0.103, 5.25)
  const badge = emblem.replace(
    '<svg ',
    '<svg x="' + -r + '" y="' + -r + '" width="' + 2 * r + '" height="' + 2 * r + '" ',
  )
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    span * 42 +
    '" height="' +
    span * 42 +
    '" viewBox="-4 -4 ' +
    span +
    ' ' +
    span +
    '"><rect x="-4" y="-4" width="' +
    span +
    '" height="' +
    span +
    '" fill="' +
    background +
    '"/><path fill="#41151a" d="' +
    blocks +
    '"/>' +
    eyes +
    '<g transform="translate(' +
    size / 2 +
    ' ' +
    size / 2 +
    ')"><circle r="' +
    (r + 0.4) +
    '" fill="' +
    background +
    '"/>' +
    badge +
    '</g></svg>'
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function Invitation({ code, active = false }: { code: string; active?: boolean }) {
  const t = useText()
  const link = new URL(roomPath(code), location.href).href
  const img = useRef<HTMLImageElement>(null)
  const qr = useMemo(() => qrImage(link), [link])
  const [result, setResult] = useState<'' | 'copied' | 'manual' | 'error'>('')
  const isHome = permanent(code)
  async function share() {
    setResult('')
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Catan Companion', url: link })
        return
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(link)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  async function download() {
    const image = img.current
    if (!image) return
    try {
      await image.decode()
      const c = document.createElement('canvas')
      c.width = c.height = image.naturalWidth
      const ctx = c.getContext('2d')
      if (!ctx) throw Error()
      ctx.drawImage(image, 0, 0)
      const png = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
      if (!png) throw Error()
      const url = URL.createObjectURL(png),
        a = document.createElement('a')
      a.href = url
      a.download = 'catan-companion-' + code + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setResult('error')
    }
  }
  return (
    <div className="invite">
      <a
        className="qr-link"
        href={link}
        aria-label={t('Abrir el enlace de la mesa', 'Open table link')}
      >
        <img
          ref={img}
          className="invite-qr"
          width="220"
          height="220"
          src={qr}
          alt={t('QR para unirse a la mesa', 'QR to join the table')}
        />
        <span className="join-code" data-code={code}>
          {printableCode(code)}
        </span>
      </a>
      <p>
        {active
          ? t(
              'Escanea el QR con el mismo navegador para recuperar tu asiento.',
              'Scan with the same browser to recover your seat.',
            )
          : isHome
            ? t(
                'Guarda este QR. En cada partida, quien entre primero abrirá la mesa para los demás.',
                'Keep this QR. The first person to join each game opens the table for everyone else.',
              )
            : t(
                'Escanead el QR o usad el código para entrar. Solo sirve para esta partida.',
                'Scan the QR or enter the code to join. This invite works for one game.',
              )}
      </p>
      <div className="stack">
        <button className="btn" onClick={share}>
          <Share2 />
          {t('Compartir enlace', 'Share link')}
        </button>
        <button className="btn" onClick={download}>
          <Download />
          {t('Exportar QR', 'Export QR')}
        </button>
      </div>
      <div role="status">
        {result === 'copied' && <small>{t('Enlace copiado', 'Link copied')}</small>}
        {result === 'error' && (
          <small>
            {t(
              'No se pudo exportar. Mantén pulsado el QR para guardarlo.',
              'Could not export. Press and hold the QR to save it.',
            )}
          </small>
        )}
        {result === 'manual' && (
          <label className="field">
            {t('Copia este enlace', 'Copy this link')}
            <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          </label>
        )}
      </div>
    </div>
  )
}
