import type { ViteDevServer } from 'vite'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, WebSocket } from 'ws'
import { validCode } from '../src/game/rooms.ts'

// Stateless same-origin relay. Guests can address only their host. The server
// assigns the unique channel ID so a guest cannot impersonate another channel.
export function attachRelay(server: NonNullable<ViteDevServer['httpServer']>) {
  const rooms = new Map<string, { owner: WebSocket; players: Map<string, WebSocket> }>()
  const hub = new WebSocketServer({ noServer: true, maxPayload: 16384, perMessageDeflate: false })
  const send = (s: WebSocket, kind: string, id = '', data?: unknown) => {
    if (s.readyState === s.OPEN) s.send(JSON.stringify({ kind, id, data }))
  }
  const reject = (s: WebSocket, reason: string) => {
    send(s, 'fail', '', reason)
    s.close()
  }
  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const url = new URL(req.url || '/', 'http://localhost')
    if (url.pathname !== '/cc-live') return
    const code = url.searchParams.get('code') || ''
    if (
      !validCode(code) ||
      !req.headers.origin ||
      !['http://', 'https://'].some((p) => req.headers.origin === p + req.headers.host)
    ) {
      socket.destroy()
      return
    }
    hub.handleUpgrade(req, socket, head, (s) => {
      s.on('error', () => s.terminate())
      if (url.searchParams.get('host') === '1') {
        if (rooms.has(code)) {
          reject(s, 'occupied')
          return
        }
        const players = new Map<string, WebSocket>()
        rooms.set(code, { owner: s, players })
        send(s, 'ready')
        s.on('message', (raw) => {
          try {
            const { id, data } = JSON.parse(raw.toString())
            const guest = players.get(id)
            if (!guest) return
            if (data === undefined) guest.close()
            else send(guest, 'data', 'host', data)
          } catch {
            s.close()
          }
        })
        s.on('close', () => {
          rooms.delete(code)
          for (const guest of players.values()) guest.close()
        })
        return
      }
      const room = rooms.get(code)
      if (!room) {
        reject(s, 'missing')
        return
      }
      if (room.players.size >= 12) {
        reject(s, 'full')
        return
      }
      const id = crypto.randomUUID()
      room.players.set(id, s)
      send(room.owner, 'open', id)
      send(s, 'open', 'host')
      s.on('message', (raw) => {
        try {
          const { data } = JSON.parse(raw.toString())
          if (data === undefined) s.close()
          else send(room.owner, 'data', id, data)
        } catch {
          s.close()
        }
      })
      s.on('close', () => {
        room.players.delete(id)
        send(room.owner, 'close', id)
      })
    })
  })
  server.on('close', () => hub.close())
}
