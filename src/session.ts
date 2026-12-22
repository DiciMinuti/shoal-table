import { create, join, move, view, type Move, type View } from './table'
import { forget, permanent, recall, remember, type Identity } from './game/rooms'
import { transport, type Connect, type Pipe } from './game/transport'

type Status = 'connecting' | 'ready' | 'offline' | 'denied' | 'closed'
export type Snapshot = {
  v?: View
  online: boolean[]
  status: Status
  error: string
  pending: boolean
  volatile: boolean
}
const problem = (error: unknown) => (error instanceof Error ? error.message : 'locked')
const record = (m: unknown): m is Record<string, unknown> =>
  !!m && typeof m === 'object' && !Array.isArray(m)

// A single trusted host serializes actions. Each guest gets a private projection
// and can only send a command for the seat authenticated on its own channel.
export class Session {
  readonly save: Identity
  private connect: () => Promise<Connect>
  private clients = new Map<Pipe, string>()
  private uplink?: Pipe
  private serial = 0
  private mayOpen: boolean
  private claiming = false
  private timer?: ReturnType<typeof setTimeout>
  private retry?: ReturnType<typeof setTimeout>
  private stopWire?: () => void
  private listeners = new Set<() => void>()
  private state: Snapshot

  constructor(save: Identity, load = transport) {
    this.save = save
    this.mayOpen = permanent(save.code) && !save.table && !recall(save.code)
    this.connect = load
    this.state = {
      status: 'connecting',
      online: [],
      pending: false,
      volatile: false,
      error: '',
      v: save.table ? view(save.table, 0) : undefined,
    }
  }
  snapshot = () => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private update(patch: Partial<Snapshot>) {
    this.state = { ...this.state, ...patch }
    for (const listener of this.listeners) listener()
  }
  private disconnect() {
    this.serial++
    clearTimeout(this.timer)
    clearTimeout(this.retry)
    this.stopWire?.()
    this.stopWire = undefined
    this.clients.clear()
    this.uplink = undefined
  }
  stop = () => this.disconnect()
  start = async (attempt = 0) => {
    this.disconnect()
    const generation = this.serial
    const alive = () => generation === this.serial
    const { code, table, key, name } = this.save
    this.update({ status: 'connecting', pending: false, error: '', online: [] })
    const fail = (error: string) => {
      if (!alive()) return
      // A printed invitation is usable without its creator. Only a *new* join
      // may open the room, and only on a definite "not found" response. A
      // disconnected guest must never fork a running game.
      if (this.mayOpen && error === 'missing' && !table) {
        this.disconnect()
        this.claiming = true
        this.save.table = create(name, key)
        void this.start()
        return
      }
      if (this.claiming && error === 'occupied') {
        this.disconnect()
        this.mayOpen = this.claiming = false
        delete this.save.table
        this.retry = setTimeout(() => void this.start(), 250)
        return
      }
      const again =
        attempt < 2 &&
        (error === 'offline' || error === 'missing' || (error === 'occupied' && !!table))
      this.disconnect()
      this.update({ status: 'offline', error, pending: false })
      if (again) this.retry = setTimeout(() => void this.start(attempt + 1), 1250 * (attempt + 1))
    }
    this.timer = setTimeout(() => fail('offline'), 13000)
    try {
      const open = await this.connect()
      if (!alive()) return
      this.stopWire = open(code, !!table, {
        ready: () => {
          if (!alive()) return
          clearTimeout(this.timer)
          this.mayOpen = this.claiming = false
          this.update({ status: 'ready' })
          this.publish()
        },
        open: (pipe) => {
          if (!alive() || table) return
          this.uplink = pipe
          pipe.send({ op: 'enter', key, name })
        },
        data: (pipe, msg) => {
          if (!alive()) return
          if (table) this.hostReceive(pipe, msg)
          else if (pipe === this.uplink) this.receive(msg)
        },
        closed: (pipe) => {
          if (!alive()) return
          if (!table) fail('offline')
          else if (this.clients.delete(pipe)) this.publish()
        },
        fail,
      })
    } catch {
      fail('offline')
    }
  }

  private hostReceive(pipe: Pipe, raw: unknown) {
    if (!record(raw)) return
    const t = this.save.table!
    const key = this.clients.get(pipe)
    try {
      if (!key) {
        if (raw.op !== 'enter' || typeof raw.name !== 'string' || typeof raw.key !== 'string')
          throw new Error('seat')
        join(t, raw.name, raw.key)
        for (const [old, k] of this.clients) {
          if (k === raw.key) {
            this.clients.delete(old)
            old.send({ op: 'denied', error: 'duplicate' })
          }
        }
        this.clients.set(pipe, raw.key)
        this.publish()
        return
      }
      const seat = t.players.findIndex((p) => p.key === key)
      if (seat <= 0) throw new Error('seat')
      if (raw.op === 'leave' && t.phase === 'lobby') {
        this.apply(0, { type: 'remove', who: seat })
        return
      }
      if (raw.op !== 'move' || raw.version !== t.version || raw.game !== t.id)
        throw new Error('stale')
      this.apply(seat, raw.move as Move, pipe)
    } catch (e) {
      if (!key) pipe.send({ op: 'denied', error: problem(e) })
      else this.publish(pipe, problem(e))
    }
  }

  private receive(raw: unknown) {
    if (!record(raw)) return
    if (raw.op === 'denied' || raw.op === 'close') {
      this.disconnect()
      if (raw.error !== 'duplicate') forget(this.save.code)
      this.update({
        status: raw.op === 'denied' ? 'denied' : 'closed',
        error: String(raw.error || 'closed'),
        v: undefined,
        pending: false,
      })
      return
    }
    if (raw.op !== 'state' || !record(raw.view) || !Array.isArray(raw.online)) return
    const v = raw.view as View
    if (!Array.isArray(v.players) || !v.players[v.seat] || !Array.isArray(v.hand) || v.seat < 1)
      return
    if (raw.reply || !this.state.pending) clearTimeout(this.timer)
    this.mayOpen = false
    this.save.name = v.players[v.seat].name
    this.update({
      status: 'ready',
      v,
      online: raw.online,
      pending: !raw.reply && this.state.pending,
      error: String(raw.error || ''),
      volatile: !remember(this.save),
    })
  }

  private publish(reply?: Pipe, error = '') {
    const t = this.save.table!
    const present = new Set(this.clients.values())
    const online = t.players.map((p, i) => !i || present.has(p.key))
    this.save.name = t.players[0].name
    const volatile = !remember(this.save)
    for (const [pipe, key] of this.clients) {
      const seat = t.players.findIndex((p) => p.key === key)
      if (seat < 1) {
        this.clients.delete(pipe)
        pipe.send({ op: 'close', error: 'removed' })
      } else {
        pipe.send({
          op: 'state',
          view: view(t, seat),
          online,
          reply: reply === pipe,
          error: reply === pipe ? error : '',
        })
      }
    }
    this.update({ v: view(t, 0), online, volatile })
  }
  private apply(seat: number, command: Move, reply?: Pipe) {
    const t = this.save.table!
    if (command?.type === 'start' && t.players.some((_, i) => !this.state.online[i]))
      throw new Error('absent')
    this.save.table = move(t, seat, command)
    this.publish(reply)
  }
  send = (m: Move) => {
    const { v, pending, status } = this.state
    if (!v || pending || status !== 'ready') return
    this.update({ error: '' })
    try {
      if (this.save.table) this.apply(0, m)
      else if (this.uplink) {
        this.update({ pending: true })
        this.timer = setTimeout(() => void this.start(), 10000)
        this.uplink.send({ op: 'move', version: v.version, game: v.id, move: m })
      }
    } catch (e) {
      this.update({ error: problem(e), pending: false })
    }
  }
  clearError = () => this.update({ error: '' })

  // If a former guest was absent when the last game closed, their browser
  // still holds a seat. Never promote it on a transient disconnection. After
  // an explicit request, try the old host once more before claiming the code.
  reopenInvitation = () => {
    if (
      this.save.table ||
      this.state.v ||
      !permanent(this.save.code) ||
      this.state.status !== 'offline' ||
      this.state.error !== 'missing'
    )
      return
    this.mayOpen = true
    void this.start()
  }
  // Rematches in a permanent room use new deck/session IDs, keeping only seats.
  rematch = () => {
    const { table, code, key, name } = this.save
    if (table?.phase !== 'won' || !permanent(code)) return
    const fresh = create(name, key)
    for (const player of table.players.slice(1)) join(fresh, player.name, player.key)
    this.save.table = fresh
    this.publish()
  }
  close = () => {
    if (this.save.table) {
      for (const c of this.clients.keys()) c.send({ op: 'close' })
    } else if (this.state.v?.phase === 'lobby') {
      this.uplink?.send({ op: 'leave' })
    }
    forget(this.save.code)
    this.stop()
  }
}
