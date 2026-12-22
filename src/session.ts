import type { DataConnection, Peer } from 'peerjs'
import { create, join, move, random, view, type Move, type Table, type View } from './table.ts'
export const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
const slot = 'shoal:v1'
export type Save = {
  code: string
  name: string
  key: string
  table?: Table
  pass: boolean
  previous?: Table
}
export function saved(): Save | null {
  try {
    return JSON.parse(localStorage.getItem(slot) || 'null')
  } catch {
    return null
  }
}
export const forget = () => localStorage.removeItem(slot)
export function openRoom(name: string, pass = false, invite = ''): Save {
  const code = invite || Array.from({ length: 6 }, () => alphabet[random(alphabet.length)]).join('')
  if (!codePattern.test(code) || !name.trim())
    throw Error('Use a name and a six-character table code.')
  const key = newId()
  return { code, name, key, pass, table: invite ? undefined : create(code, name, key) }
}
export class Session {
  peer?: Peer
  uplink?: DataConnection
  clients = new Map<DataConnection, string>()
  status = 'Connecting…'
  error = ''
  v?: View
  hidden = false
  pending = false
  timer?: ReturnType<typeof setTimeout>
  generation = 0
  constructor(
    public save: Save,
    public update: () => void,
  ) {}
  persist() {
    try {
      localStorage.setItem(slot, JSON.stringify(this.save))
    } catch {
      this.error = 'This device cannot save progress. Keep this page open.'
    }
  }
  fail(e: unknown) {
    this.pending = false
    this.error = e instanceof Error ? e.message : String(e)
    this.update()
  }
  stop() {
    this.generation++
    clearTimeout(this.timer)
    this.peer?.destroy()
    this.peer = undefined
    this.uplink = undefined
    this.clients.clear()
  }
  async start(attempt = 0) {
    this.stop()
    const gen = this.generation
    this.error = ''
    this.pending = false
    if (this.save.table) {
      this.hidden = this.save.pass && this.save.table.phase !== 'lobby'
      this.publish()
      if (this.save.pass) {
        this.status = 'One phone'
        this.update()
        return
      }
    }
    this.status = 'Connecting…'
    this.update()
    const unavailable = () => {
      if (gen === this.generation) {
        this.status = 'Disconnected'
        this.pending = false
        this.update()
      }
    }
    this.timer = setTimeout(() => {
      if (gen === this.generation && !this.save.table && attempt < 1) {
        this.start(attempt + 1)
      } else unavailable()
    }, 12000)
    try {
      const { Peer } = await import('peerjs')
      if (gen !== this.generation) return
      const id = 'shoal-v1-' + this.save.code
      const peer = (this.peer = this.save.table
        ? new Peer(id, { secure: true })
        : new Peer({ secure: true }))
      peer.on('error', (e) => {
        if (gen !== this.generation) return
        if (this.save.table && peer.open && e.type !== 'unavailable-id') return
        unavailable()
        this.fail(
          e.type === 'peer-unavailable'
            ? 'Can’t find the host. Check the code and keep the host screen open.'
            : 'Connection interrupted. Try the same Wi-Fi or share one phone.',
        )
      })
      peer.on('disconnected', () => {
        if (gen === this.generation && !peer.destroyed) {
          unavailable()
          peer.reconnect()
        }
      })
      peer.on('connection', (c) => {
        if (!this.save.table || gen !== this.generation) {
          c.close()
          return
        }
        c.on('data', (msg) => {
          if (gen === this.generation) this.receive(c, msg)
        })
        const drop = () => {
          this.clients.delete(c)
          this.update()
        }
        c.on('close', drop)
        c.on('error', drop)
      })
      peer.on('open', () => {
        if (gen !== this.generation) return
        if (this.save.table) {
          clearTimeout(this.timer)
          this.status = 'Connected'
          this.update()
          return
        }
        if (this.uplink?.open) {
          this.status = 'Connected'
          this.update()
          return
        }
        const c = (this.uplink = peer.connect(id, { reliable: true, serialization: 'json' }))
        const greet = () => {
          if (!c.open || gen !== this.generation || this.status !== 'Connecting…') return
          c.send({ name: this.save.name, key: this.save.key })
          setTimeout(greet, 2200)
        }
        c.on('open', greet)
        c.on('data', (msg: any) => {
          if (gen !== this.generation) return
          clearTimeout(this.timer)
          this.pending = false
          if (msg.error) {
            if (!this.v) {
              unavailable()
              c.close()
            }
            this.fail(msg.error)
            return
          }
          this.status = 'Connected'
          this.v = msg
          this.persist()
          this.update()
        })
        c.on('error', unavailable)
        c.on('close', unavailable)
      })
    } catch {
      unavailable()
      this.fail('Can’t connect here. Try a current browser or pass one phone.')
    }
  }
  receive(c: DataConnection, msg: any) {
    const t = this.save.table!
    try {
      const key = this.clients.get(c)
      if (!key) {
        if (typeof msg.name !== 'string' || msg.name.length > 20)
          throw Error('Use up to 20 characters.')
        const seat = join(t, msg.name, msg.key)
        if (!seat) throw Error('Reserved seat.')
        this.clients.set(c, msg.key)
        if (t.phase === 'lobby') this.save.previous = undefined
        this.publish()
        return
      }
      const seat = t.players.findIndex((p) => p.key === key)
      if (seat > 0 && msg.key === key) {
        if (c.open) c.send(view(t, seat))
        return
      }
      if (seat <= 0 || msg.version !== t.version)
        throw Error('The table changed. Check the latest move.')
      this.apply(seat, msg.move)
    } catch (e) {
      if (c.open) c.send({ error: e instanceof Error ? e.message : 'Check that move.' })
    }
  }
  publish() {
    const t = this.save.table!
    this.persist()
    this.v = view(t, this.save.pass ? this.nextSeat() : 0)
    for (const [c, k] of this.clients) {
      const i = t.players.findIndex((p) => p.key === k)
      if (i < 1) {
        this.clients.delete(c)
        c.close()
        continue
      }
      if (c.open) {
        try {
          c.send(view(t, i))
        } catch {
          this.clients.delete(c)
        }
      }
    }
    this.update()
  }
  nextSeat() {
    const t = this.save.table!
    return t.offer?.to ?? (t.phase === 'discard' ? t.players.findIndex((p) => p.owed) : t.turn)
  }
  apply(seat: number, m: Move) {
    const t = this.save.table!
    const next = move(t, seat, m)
    this.save.previous = t.phase === 'lobby' ? undefined : t
    this.save.table = next
    if (this.save.pass && this.nextSeat() !== seat) this.hidden = true
    this.publish()
  }
  send(m: Move) {
    this.error = ''
    try {
      if (this.save.table) this.apply(this.v!.seat, m)
      else {
        if (!this.uplink?.open || this.pending) throw Error('Reconnect to the table first.')
        this.pending = true
        this.uplink.send({ version: this.v!.version, move: m })
        this.update()
        clearTimeout(this.timer)
        this.timer = setTimeout(() => {
          if (this.pending) {
            this.pending = false
            this.status = 'Disconnected'
            this.update()
          }
        }, 10000)
      }
    } catch (e) {
      this.fail(e)
    }
  }
  add(name: string) {
    try {
      join(this.save.table!, name, newId())
      this.error = ''
      this.publish()
    } catch (e) {
      this.fail(e)
    }
  }
  undo() {
    if (!this.save.previous || !this.save.table) return
    this.save.previous.version = this.save.table.version + 1
    this.save.table = this.save.previous
    this.save.previous = undefined
    this.hidden = this.save.pass
    this.error = ''
    this.publish()
  }
}
