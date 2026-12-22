export type Pipe = { send: (message: unknown) => void; close: () => void }
export type Handlers = {
  ready: () => void
  open: (p: Pipe) => void
  data: (p: Pipe, raw: unknown) => void
  closed: (p: Pipe) => void
  fail: (code: string) => void
}
export type Connect = (code: string, host: boolean, h: Handlers) => () => void

// The dev server (and the optional LAN preview) pair phones on the same origin.
// A normal static build requires no app server and uses a WebRTC data channel.
export async function transport(): Promise<Connect> {
  if (import.meta.env.DEV || import.meta.env.MODE === 'lan') return local
  const { Peer } = await import('peerjs')
  return (code, host, h) => {
    const id = 'cc-table-v2-' + code.toLowerCase()
    const peer = host ? new Peer(id, { secure: true }) : new Peer({ secure: true })
    const attach = (conn: import('peerjs').DataConnection) => {
      if (!host && conn.peer !== id) {
        conn.close()
        return
      }
      const pipe: Pipe = {
        send: (m) => {
          if (conn.open) void Promise.resolve(conn.send(m)).catch(() => pipe.close())
        },
        close: () => conn.close(),
      }
      conn.on('open', () => h.open(pipe))
      conn.on('data', (msg) => h.data(pipe, msg))
      conn.on('close', () => h.closed(pipe))
      conn.on('error', () => {
        conn.close()
        h.closed(pipe)
      })
    }
    peer.on('connection', (conn) => {
      if (host) attach(conn)
      else conn.close()
    })
    peer.on('open', () => {
      if (host) h.ready()
      else attach(peer.connect(id, { reliable: true, serialization: 'json' }))
    })
    peer.on('disconnected', () => h.fail('offline'))
    peer.on('error', (e) => {
      if (host && peer.open && e.type !== 'unavailable-id') return
      h.fail(
        e.type === 'peer-unavailable'
          ? 'missing'
          : e.type === 'unavailable-id'
            ? 'occupied'
            : 'offline',
      )
    })
    return () => peer.destroy()
  }
}

const local: Connect = (code, host, h) => {
  const url = new URL('/cc-live', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('code', code)
  if (host) url.searchParams.set('host', '1')
  const socket = new WebSocket(url)
  const peers = new Map<string, Pipe>()
  const write = (id: string, data?: unknown) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ id, data }))
  }
  socket.onmessage = (event) => {
    const { kind, id, data } = JSON.parse(event.data)
    if (kind === 'ready') {
      h.ready()
      return
    }
    if (kind === 'fail') {
      h.fail(data)
      return
    }
    if (kind === 'open') {
      const pipe: Pipe = { send: (m) => write(id, m), close: () => write(id) }
      peers.set(id, pipe)
      h.open(pipe)
      return
    }
    const pipe = peers.get(id)
    if (!pipe) return
    if (kind === 'close') {
      peers.delete(id)
      h.closed(pipe)
    }
    if (kind === 'data') h.data(pipe, data)
  }
  socket.onclose = () => h.fail('offline')
  return () => {
    socket.onclose = null
    socket.close()
  }
}
