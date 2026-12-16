import { CheckCircle2, ChevronDown, ExternalLink, GitBranch, LogOut, Plus, Wallet, X, XCircle } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../lib/app'
import { NETWORKS, REPO_URL, type NetworkId } from '../lib/config'
import { gnot, short } from '../lib/format'
import { href, type Route } from '../lib/router'
import { Avatar, Spinner } from './ui'

export function Logo() {
  return (
    <a href={href.home()} className="flex items-center gap-2.5" aria-label="Shiplog home">
      <svg viewBox="0 0 64 64" className="size-8">
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fcd34d" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#lg)" />
        <path d="M16 40h32l-5 8H21z" fill="#1c1208" />
        <path d="M31 14v22h-12z" fill="#1c1208" />
        <path d="M34 18v18h10z" fill="#1c1208" opacity=".7" />
      </svg>
      <span className="text-[17px] font-bold tracking-tight">Shiplog</span>
    </a>
  )
}

const NAV: { label: string; to: string; match: Route['name'][] }[] = [
  { label: 'Explore', to: href.explore(), match: ['explore'] },
  { label: 'Live feed', to: href.feed(), match: ['feed'] },
  { label: 'Leaderboard', to: href.leaderboard(), match: ['leaderboard'] },
]

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close()
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [open, close])
  return ref
}

function NetworkSwitch() {
  const { net, setNetwork } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const ids: NetworkId[] = import.meta.env.DEV ? ['mainnet', 'testnet', 'local'] : ['mainnet', 'testnet']
  const dot = net.id === 'mainnet' ? 'bg-emerald-400' : net.id === 'testnet' ? 'bg-sky-400' : 'bg-violet-400'
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost h-9 px-3 text-xs">
        <span className={`size-2 rounded-full ${dot} shadow-[0_0_8px_currentColor]`} />
        <span className="hidden sm:inline">{net.label}</span>
        <ChevronDown className="size-3.5 text-ink-400" />
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-ink-900 p-1.5 shadow-2xl">
          {ids.map((id) => (
            <button
              key={id}
              onClick={() => {
                setNetwork(id)
                setOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-white/5 ${net.id === id ? 'text-ink-100' : 'text-ink-300'}`}
            >
              <span>
                {NETWORKS[id].label}
                <span className="block font-mono text-[11px] text-ink-400">{NETWORKS[id].chainId}</span>
              </span>
              {net.id === id && <CheckCircle2 className="size-4 text-brand-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function WalletButton() {
  const { address, connect, connecting, disconnect, balance, net } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  if (!address) {
    return (
      <button onClick={connect} disabled={connecting} className="btn-primary h-9">
        {connecting ? <Spinner /> : <Wallet className="size-4" />}
        Connect
      </button>
    )
  }
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost h-9 pr-3 pl-1.5">
        <Avatar seed={address} label={address.slice(2, 4)} size={26} rounded="rounded-lg" />
        <span className="hidden font-mono text-xs sm:inline">{short(address)}</span>
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-white/10 bg-ink-900 p-1.5 shadow-2xl">
          <div className="px-3 py-2.5">
            <div className="text-xs text-ink-400">Balance on {net.label}</div>
            <div className="text-lg font-bold tabular-nums">{balance === null ? '—' : `${gnot(balance)} GNOT`}</div>
          </div>
          <a href={href.builder(address)} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm text-ink-200 hover:bg-white/5">
            Your profile
          </a>
          <a href={href.new()} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 text-sm text-ink-200 hover:bg-white/5">
            Register a project
          </a>
          <button
            onClick={() => {
              disconnect()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink-400 hover:bg-white/5 hover:text-ink-100"
          >
            <LogOut className="size-4" /> Disconnect
          </button>
        </div>
      )}
    </div>
  )
}

export function Header({ route }: { route: Route }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <a
              key={n.to}
              href={n.to}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                n.match.includes(route.name) ? 'bg-white/[0.06] text-ink-100' : 'text-ink-400 hover:text-ink-100'
              }`}
            >
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a href={href.new()} className="btn-ghost hidden h-9 px-3 sm:inline-flex">
            <Plus className="size-4" /> New project
          </a>
          <NetworkSwitch />
          <WalletButton />
        </div>
      </div>
      <nav className="scrollbar-none flex gap-1 overflow-x-auto border-t border-white/[0.04] px-4 py-2 md:hidden">
        {NAV.map((n) => (
          <a
            key={n.to}
            href={n.to}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${n.match.includes(route.name) ? 'bg-white/[0.06] text-ink-100' : 'text-ink-400'}`}
          >
            {n.label}
          </a>
        ))}
        <a href={href.new()} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-300">
          + New project
        </a>
      </nav>
    </header>
  )
}

export function Footer() {
  const { net } = useApp()
  return (
    <footer className="mt-24 border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-2 max-w-sm text-sm text-ink-400">The public changelog for everything built on Gno.land. Every release is a transaction.</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-400">
          <a className="inline-flex items-center gap-1.5 hover:text-ink-100" href={`${net.gnoweb}/r/${net.realm.replace(/^gno\.land\/r\//, '')}`} target="_blank" rel="noreferrer">
            Realm on gnoweb <ExternalLink className="size-3.5" />
          </a>
          <a className="inline-flex items-center gap-1.5 hover:text-ink-100" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitBranch className="size-4" /> Source
          </a>
          <span className="font-mono text-xs leading-5">{net.realm}</span>
        </div>
      </div>
    </footer>
  )
}

export function Toasts() {
  const { toasts, dismiss } = useApp()
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex gap-3 rounded-2xl border border-white/10 bg-ink-850/95 p-4 shadow-2xl backdrop-blur">
          <div className="pt-0.5">
            {t.kind === 'pending' && <Spinner className="size-5 text-brand-400" />}
            {t.kind === 'success' && <CheckCircle2 className="size-5 text-emerald-400" />}
            {t.kind === 'error' && <XCircle className="size-5 text-rose-400" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-ink-100">{t.title}</div>
            {t.body && <div className="mt-0.5 text-sm break-words text-ink-400">{t.body}</div>}
            {t.link && (
              <a href={t.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-300">
                Open <ExternalLink className="size-3" />
              </a>
            )}
          </div>
          <button onClick={() => dismiss(t.id)} className="self-start text-ink-400 hover:text-ink-100" aria-label="Dismiss">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">{children}</main>
}
