import { useEffect, useState } from 'react'
import type { Network } from './config'

export interface ChainHead {
  height: number
  time: number // unix ms of the latest block
}

// useChainHead polls the node's /status for the latest block. Returns null
// until the first answer, and keeps the last good value if a poll fails.
export function useChainHead(net: Network, every = 4000): ChainHead | null {
  const [head, setHead] = useState<ChainHead | null>(null)
  useEffect(() => {
    let alive = true
    setHead(null)
    const tick = async () => {
      try {
        const res = await fetch(net.rpc, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'status', params: {} }),
        })
        const body = await res.json()
        const info = body?.result?.sync_info
        const height = Number(info?.latest_block_height)
        if (alive && height > 0) setHead({ height, time: Date.parse(info.latest_block_time) || Date.now() })
      } catch {
        /* keep the last value */
      }
    }
    tick()
    const id = setInterval(tick, every)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [net.rpc, every])
  return head
}

// useNow ticks once a second, for live clocks.
export function useNow(every = 1000): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(id)
  }, [every])
  return now
}
