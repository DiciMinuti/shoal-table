import { cleanName, create, newKey, random, type Table } from '../table.ts'

export type Identity = { code: string; name: string; key: string; table?: Table }
export const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const cleanCode = (code: string) => code.replace(/[-\s]/g, '').toUpperCase()
export const validCode = (code: string) => /^[A-HJ-NP-Z2-9]{6}(?:[A-HJ-NP-Z2-9]{2})?$/.test(code)
export const permanent = (code: string) => code.length === 8
export const roomPath = (code: string) => '#mesa/' + code
export const printableCode = (code: string) =>
  code.slice(0, code.length / 2) + ' ' + code.slice(code.length / 2)
const slot = (key: string) => 'cc2.' + key

// A device keeps its own credentials, never in the invitation link.
export function read(key: string): string {
  try {
    return localStorage.getItem(slot(key)) || ''
  } catch {
    return ''
  }
}

export function recall(code = read('recent')): Identity | undefined {
  if (!validCode(code)) return
  try {
    const saved = JSON.parse(read(code))
    if (saved?.code !== code || typeof saved.name !== 'string' || !/^[a-f0-9]{32}$/.test(saved.key))
      return
    if (saved.table && (!saved.table.players?.length || saved.table.players[0].key !== saved.key))
      return
    return saved
  } catch {
    return
  }
}

export function remember(s: Identity) {
  try {
    localStorage.setItem(slot(s.code), JSON.stringify(s))
    localStorage.setItem(slot('recent'), s.code)
    localStorage.setItem(slot('name'), s.name)
    return true
  } catch {
    return false
  }
}

export function forget(code: string) {
  try {
    localStorage.removeItem(slot(code))
    if (read('recent') === code) localStorage.removeItem(slot('recent'))
  } catch {
    /* Memory-only game. */
  }
}

// Creating a reusable invitation is entirely local. No seat or deck yet.
export function makeCode(reusable: boolean) {
  return Array.from({ length: reusable ? 8 : 6 }, () => alphabet[random(alphabet.length)]).join('')
}
export function host(name: string): Identity {
  const key = newKey()
  return { key, code: makeCode(false), name: cleanName(name), table: create(name, key) }
}
export function guest(code: string, name: string): Identity {
  const normalized = cleanCode(code)
  if (!validCode(normalized)) throw new Error('code')
  return { key: newKey(), code: normalized, name: cleanName(name) }
}
