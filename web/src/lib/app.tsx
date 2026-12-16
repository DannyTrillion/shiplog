import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as adena from './adena'
import { NETWORKS, initialNetwork, saveNetwork, type Network, type NetworkId } from './config'
import { api, balance as fetchBalance } from './gno'

export interface Toast {
  id: number
  kind: 'success' | 'error' | 'pending'
  title: string
  body?: string
  link?: string
}

interface AppState {
  net: Network
  setNetwork(id: NetworkId): void
  address: string | null
  balance: number | null
  connecting: boolean
  connect(): Promise<string | null>
  disconnect(): void
  // version bumps after each confirmed transaction, so views refetch.
  version: number
  refresh(): void
  toasts: Toast[]
  toast(t: Omit<Toast, 'id'>, ms?: number): number
  dismiss(id: number): void
  // tx signs and sends a call, with toasts. It resolves to true on success.
  tx(label: string, func: string, args: (string | number)[], send?: number): Promise<boolean>
}

const Ctx = createContext<AppState | null>(null)

const ADDR_KEY = 'shiplog.address'

export function AppProvider({ children }: { children: ReactNode }) {
  const [netId, setNetId] = useState<NetworkId>(initialNetwork)
  const net = NETWORKS[netId]
  const [address, setAddress] = useState<string | null>(() => localStorage.getItem(ADDR_KEY))
  const [bal, setBal] = useState<number | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [version, setVersion] = useState(0)
  const [toasts, setToasts] = useState<Toast[]>([])
  const seq = useRef(0)

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (t: Omit<Toast, 'id'>, ms = 5000) => {
      const id = ++seq.current
      setToasts((all) => [...all.slice(-3), { ...t, id }])
      if (ms > 0) setTimeout(() => dismiss(id), ms)
      return id
    },
    [dismiss],
  )

  const setNetwork = useCallback((id: NetworkId) => {
    saveNetwork(id)
    setNetId(id)
    setVersion((v) => v + 1)
  }, [])

  const connect = useCallback(async () => {
    if (!adena.hasAdena()) {
      toast({ kind: 'error', title: 'Adena wallet not found', body: 'Install Adena to sign transactions.', link: 'https://adena.app' }, 8000)
      return null
    }
    setConnecting(true)
    try {
      const addr = await adena.connect(net)
      setAddress(addr)
      localStorage.setItem(ADDR_KEY, addr)
      return addr
    } catch (e) {
      toast({ kind: 'error', title: 'Could not connect', body: (e as Error).message })
      return null
    } finally {
      setConnecting(false)
    }
  }, [net, toast])

  const disconnect = useCallback(() => {
    setAddress(null)
    localStorage.removeItem(ADDR_KEY)
  }, [])

  // Keep the stored address in step with the wallet.
  useEffect(() => {
    const sync = async () => {
      const acc = await adena.currentAccount()
      if (acc && localStorage.getItem(ADDR_KEY)) {
        setAddress(acc.address)
        localStorage.setItem(ADDR_KEY, acc.address)
      }
    }
    const t = setTimeout(() => {
      sync()
      adena.onWalletChange(sync)
    }, 400) // Adena injects itself shortly after load.
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!address) {
      setBal(null)
      return
    }
    fetchBalance(net, address).then(setBal, () => setBal(null))
  }, [address, net, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  const tx = useCallback(
    async (label: string, func: string, args: (string | number)[], send = 0) => {
      let from = address
      if (!from) from = await connect()
      if (!from) return false
      const pending = toast({ kind: 'pending', title: label, body: 'Confirm in Adena…' }, 0)
      try {
        const res = await adena.call(net, from, func, args, send)
        dismiss(pending)
        toast({
          kind: 'success',
          title: label,
          body: res?.height ? `Included in block ${res.height}` : 'Confirmed on-chain',
          link: res?.hash && net.id !== 'local' ? `${net.gnoweb}/r/${net.realm.replace(/^gno\.land\/r\//, '')}` : undefined,
        })
        // Give the node a beat to index the block before refetching.
        // and again in case the node is slow to serve the new state.
        for (const ms of [600, 2500, 6000]) setTimeout(() => setVersion((v) => v + 1), ms)
        return true
      } catch (e) {
        dismiss(pending)
        toast({ kind: 'error', title: 'Transaction not sent', body: (e as Error).message }, 9000)
        return false
      }
    },
    [address, connect, dismiss, net, toast],
  )

  const value = useMemo<AppState>(
    () => ({ net, setNetwork, address, balance: bal, connecting, connect, disconnect, version, refresh, toasts, toast, dismiss, tx }),
    [net, setNetwork, address, bal, connecting, connect, disconnect, version, refresh, toasts, toast, dismiss, tx],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside AppProvider')
  return v
}

export interface Loaded<T> {
  data: T | undefined
  error: string | null
  loading: boolean
}

// useApi reads a JSON endpoint and refetches after transactions or a network switch.
export function useApi<T>(path: string | null, params: Record<string, string | number | undefined> = {}): Loaded<T> {
  const { net, version } = useApp()
  const key = JSON.stringify(params)
  const [state, setState] = useState<Loaded<T>>({ data: undefined, error: null, loading: true })
  const lastPath = useRef<string | null>(null)
  useEffect(() => {
    if (!path) return
    let live = true
    // Keep showing old data while refetching the same view; clear on a new view.
    const samePath = lastPath.current === `${net.id}:${path}:${key}`
    lastPath.current = `${net.id}:${path}:${key}`
    setState((s) => ({ data: samePath ? s.data : undefined, error: null, loading: true }))
    api<T>(net, path, JSON.parse(key)).then(
      (data) => live && setState({ data, error: null, loading: false }),
      (e: Error) => live && setState((s) => ({ data: samePath ? s.data : undefined, error: e.message, loading: false })),
    )
    return () => {
      live = false
    }
  }, [net, path, key, version])
  return state
}

export interface Paged<T> {
  items: T[]
  total?: number
  loading: boolean
  error: string | null
  done: boolean
  more(): void
}

// usePaged reads an endpoint page by page (offset/limit) and accumulates items.
export function usePaged<T>(path: string, params: Record<string, string | number | undefined>, pageSize = 20): Paged<T> {
  const { net, version } = useApp()
  const key = JSON.stringify(params)
  const [pages, setPages] = useState(1)
  const [state, setState] = useState<{ items: T[]; total?: number; loading: boolean; error: string | null; done: boolean }>({
    items: [],
    loading: true,
    error: null,
    done: false,
  })
  const viewKey = `${net.id}:${path}:${key}`
  const lastView = useRef(viewKey)
  useEffect(() => {
    if (lastView.current !== viewKey) {
      lastView.current = viewKey
      setPages(1)
    }
  }, [viewKey])
  useEffect(() => {
    let live = true
    setState((s) => ({ ...s, loading: true, error: null }))
    // Refetch every loaded page so a refresh after a transaction stays complete.
    api<{ items: T[]; total?: number }>(net, path, { ...JSON.parse(key), offset: 0, limit: Math.min(50, pageSize * pages) })
      .then(async (first) => {
        let items = first.items
        let last = first.items.length
        while (items.length < pageSize * pages && last === 50) {
          const next = await api<{ items: T[] }>(net, path, { ...JSON.parse(key), offset: items.length, limit: 50 })
          items = items.concat(next.items)
          last = next.items.length
        }
        if (!live) return
        const total = first.total
        setState({
          items,
          total,
          loading: false,
          error: null,
          done: total !== undefined ? items.length >= total : items.length < pageSize * pages,
        })
      })
      .catch((e: Error) => live && setState((s) => ({ ...s, loading: false, error: e.message })))
    return () => {
      live = false
    }
  }, [net, path, key, pages, pageSize, version])
  return { ...state, more: () => setPages((p) => p + 1) }
}
