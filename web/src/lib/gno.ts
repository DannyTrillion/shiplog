import type { Network } from './config'

export class ChainError extends Error {}

function b64encode(s: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)))
}
function b64decode(s: string): string {
  const bin = atob(s)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

let rpcId = 0

async function abciQuery(net: Network, path: string, data: string): Promise<string> {
  const res = await fetch(net.rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method: 'abci_query', params: { path, data: b64encode(data) } }),
  })
  if (!res.ok) throw new ChainError(`RPC ${res.status}`)
  const body = await res.json()
  const base = body?.result?.response?.ResponseBase
  if (!base) throw new ChainError(body?.error?.message ?? 'Bad RPC response')
  if (base.Error) throw new ChainError(cleanLog(base.Log) || 'Query failed')
  return base.Data ? b64decode(base.Data) : ''
}

function cleanLog(log: string | undefined): string {
  if (!log) return ''
  const line = log.split('\n').find((l) => l.trim()) ?? log
  return line.replace(/^.*?shiplog: /, '')
}

// render calls the realm's Render(path) through vm/qrender.
export function render(net: Network, path: string): Promise<string> {
  return abciQuery(net, 'vm/qrender', `${net.realm}:${path}`)
}

// api reads one of the realm's JSON endpoints (Render("api/...")).
export async function api<T>(net: Network, path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') q.set(k, String(v))
  }
  const qs = q.toString()
  const raw = await render(net, `api/${path}${qs ? `?${qs}` : ''}`)
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new ChainError('Shiplog is not deployed on this network yet')
  }
  if (data && typeof data === 'object' && 'error' in data) {
    throw new ChainError(String((data as { error: string }).error))
  }
  return data as T
}

// balance returns an address's GNOT balance in ugnot.
export async function balance(net: Network, addr: string): Promise<number> {
  const raw = await abciQuery(net, `bank/balances/${addr}`, '')
  const m = /"?(\d+)ugnot/.exec(raw)
  return m ? Number(m[1]) : 0
}
