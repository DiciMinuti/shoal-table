import { useEffect, useRef } from 'react'
import { useText } from '../locale'
import type { Dice as Values } from '../table'
import { paint } from './dice-paint'
export const ROLL_MS = 1020

export function Dice({
  pair,
  rolling,
  canRoll,
  roll,
  faces = false,
}: {
  pair: Values | null
  rolling: boolean
  canRoll: boolean
  roll: () => void
  faces?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const t = useText()
  const left = pair?.[0] ?? 5,
    right = pair?.[1] ?? 3
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0
    const started = performance.now()
    const draw = (now: number) => {
      const progress = rolling ? Math.min(1, (now - started) / ROLL_MS) : 1
      paint(ctx, [left, right], progress)
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    draw(started)
    return () => cancelAnimationFrame(frame)
  }, [left, right, rolling])
  const text = rolling
    ? t('Rodando…', 'Rolling…')
    : pair
      ? left + right === 7
        ? faces
          ? t('7 · Tormenta', '7 · Storm')
          : t('7 · El ladrón', '7 · The robber')
        : faces
          ? left + ' · ' + right
          : String(left + right)
      : canRoll
        ? t('Tirar dados', 'Roll dice')
        : t('Esperando tirada', 'Waiting for roll')
  return (
    <button
      className="dice-tool"
      disabled={!canRoll}
      onClick={roll}
      aria-label={pair && !rolling ? left + ' + ' + right + ' = ' + (left + right) : text}
    >
      <canvas ref={ref} width="790" height="486" aria-hidden="true" />
      <span aria-live="polite" className={'tool-label' + (pair && !rolling ? ' result' : '')}>
        {text}
      </span>
    </button>
  )
}
