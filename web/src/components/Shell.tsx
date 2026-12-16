import { CheckCircle2, ChevronDown, Compass, ExternalLink, GitBranch, House, LogOut, Plus, Radio, Search, Trophy, UserRound, Wallet, X, XCircle } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApi, useApp } from '../lib/app'
import { NETWORKS, REPO_URL, type NetworkId } from '../lib/config'
import { ago, gnot, short } from '../lib/format'
import { go, href, type Route } from '../lib/router'
import type { Page as PageOf, Release } from '../lib/types'
import { LiveDot } from './Decor'
import { LogoMark, PixelAvatar } from './Pixel'
import { Backdrop } from './Dash'
import { Spinner } from './ui'
import { SkipperArt, askSkipper } from './Skipper'

export function Logo({ sub }: { sub?: boolean }) {
  return (
    <a href={href.home()} className="flex items-center gap-2.5" aria-label="Shiplog home">
      <LogoMark size={30} />
      <span className="leading-none">
        <span className="display-sm block text-[18px]">Shiplog</span>
        {sub && <span className="mt-0.5 block font-mono text-[10px] tracking-[0.14em] text-brand-400 uppercase">on Gno.land</span>}
      </span>
    </a>
  )
}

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

function Menu({ open, children, className = 'right-0' }: { open: boolean; children: ReactNode; className?: string }) {
  if (!open) return null
  return <div className={`animate-fade-up absolute z-50 mt-2 w-60 overflow-hidden rounded-[12px] border border-white/10 bg-ink-850 p-1.5 shadow-2xl ${className}`}>{children}</div>
}

export function NetworkSwitch({ up, compact }: { up?: boolean; compact?: boolean }) {
  const { net, setNetwork } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const ids: NetworkId[] = ['mainnet', 'testnet', 'local']
  const dot = net.id === 'mainnet' ? 'bg-emerald-400' : net.id === 'testnet' ? 'bg-sky-400' : 'bg-violet-400'
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Network: ${net.label}. Switch network`}
        className={`btn-ghost h-10 text-xs ${compact ? 'gap-1.5 px-2.5 sm:gap-2 sm:px-3' : 'w-full justify-between px-3'}`}
      >
        <span className="flex items-center gap-2">
          <span className={`size-2 rounded-[2px] ${dot}`} />
          <span className={compact ? 'hidden sm:inline' : ''}>{net.label}</span>
          <span className={`font-mono text-[10px] text-ink-400 ${compact ? 'hidden xl:inline' : ''}`}>{net.chainId}</span>
        </span>
        <ChevronDown className="size-3.5 text-ink-400" />
      </button>
      <Menu open={open} className={up ? 'bottom-12 left-0' : 'right-0'}>
        {ids.map((id) => (
          <button
            key={id}
            onClick={() => {
              setNetwork(id)
              setOpen(false)
            }}
            className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-sm transition hover:bg-white/5 ${net.id === id ? 'text-ink-100' : 'text-ink-300'}`}
          >
            <span>
              {NETWORKS[id].label}
              <span className="block font-mono text-[10.5px] text-ink-400">
                {NETWORKS[id].chainId}
                {id === 'local' && ' · needs gnodev running'}
              </span>
            </span>
            {net.id === id && <CheckCircle2 className="size-4 text-brand-400" />}
          </button>
        ))}
      </Menu>
    </div>
  )
}

export function WalletButton() {
  const { address, connect, connecting, disconnect, balance, net } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  if (!address) {
    return (
      <button onClick={connect} disabled={connecting} className="btn-primary h-10">
        {connecting ? <Spinner /> : <Wallet className="size-4" />}
        Connect
      </button>
    )
  }
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost h-10 pr-3 pl-1.5">
        <PixelAvatar seed={address} size={28} rounded="rounded-[8px]" />
        <span className="hidden font-mono text-xs sm:inline">{short(address)}</span>
      </button>
      <Menu open={open}>
        <div className="px-3 py-2.5">
          <div className="label mb-0">Balance · {net.label}</div>
          <div className="display-sm mt-1 text-xl tabular-nums">{balance === null ? '—' : `${gnot(balance)} GNOT`}</div>
        </div>
        <a href={href.builder(address)} onClick={() => setOpen(false)} className="block rounded-[12px] px-3 py-2 text-sm text-ink-200 hover:bg-white/5">
          Your profile
        </a>
        <a href={href.new()} onClick={() => setOpen(false)} className="block rounded-[12px] px-3 py-2 text-sm text-ink-200 hover:bg-white/5">
          Launch a project
        </a>
        <button
          onClick={() => {
            disconnect()
            setOpen(false)
          }}
          className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-sm text-ink-400 hover:bg-white/5 hover:text-ink-100"
        >
          <LogOut className="size-4" /> Disconnect
        </button>
      </Menu>
    </div>
  )
}

// AskButton opens Skipper from the header on phones, where a floating
// button would sit on top of content.
export function AskButton() {
  return (
    <button onClick={askSkipper} aria-label="Ask Skipper" className="relative grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand-400/25 bg-ink-950/60 lg:hidden">
      <SkipperArt size={26} className="!animate-none" />
    </button>
  )
}

// ---- Landing layout: a floating, bracketed nav over the hero. ----

export function LandingNav() {
  return (
    <div className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6">
      <nav className="brackets mx-auto flex h-16 max-w-6xl items-center gap-3 rounded-[12px] border border-white/[0.08] bg-ink-950/70 px-3 pl-4 backdrop-blur-xl sm:gap-6">
        <Logo />
        <span className="hidden h-5 w-px bg-white/10 md:block" />
        <span className="hidden font-mono text-[11px] tracking-[0.16em] text-ink-400 uppercase md:block">The on-chain changelog</span>
        <div className="ml-auto flex items-center gap-2">
          <a href={href.explore()} className="btn-ghost hidden h-10 sm:inline-flex">
            Explore
          </a>
          <a href={href.feed()} className="btn-ghost hidden h-10 lg:inline-flex">
            Live feed
          </a>
          <a href={href.new()} className="btn-ghost hidden h-10 md:inline-flex">
            Launch
          </a>
          <AskButton />
          <NetworkSwitch compact />
          <WalletButton />
        </div>
      </nav>
    </div>
  )
}

// ---- Phones: a bottom tab bar in thumb reach, with Launch in the middle. ----

export function MobileTabs({ active }: { active: Route['name'] }) {
  const tabs = [
    { label: 'Home', to: href.home(), icon: House, on: ['home'] },
    { label: 'Explore', to: href.explore(), icon: Compass, on: ['explore', 'project', 'release', 'builder'] },
    { label: 'Launch', to: href.new(), icon: Plus, on: ['new'], main: true },
    { label: 'Feed', to: href.feed(), icon: Radio, on: ['feed'] },
    { label: 'Ranks', to: href.leaderboard(), icon: Trophy, on: ['leaderboard'] },
  ]
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/[0.07] bg-ink-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/40 to-transparent" />
      <div className="mx-auto grid h-[64px] max-w-md grid-cols-5">
        {tabs.map((t) => {
          const on = t.on.includes(active)
          if (t.main)
            return (
              <a key={t.label} href={t.to} aria-current={on ? 'page' : undefined} className="flex flex-col items-center justify-center gap-1">
                <span className={`grid size-10 place-items-center rounded-[13px] shadow-[0_8px_24px_-8px_rgb(27_225_255/0.7)] transition active:scale-95 ${on ? 'bg-brand-300 text-ink-950' : 'bg-brand-400 text-ink-950'}`}>
                  <t.icon className="size-5" strokeWidth={2.4} />
                </span>
                <span className="sr-only">{t.label}</span>
              </a>
            )
          return (
            <a key={t.label} href={t.to} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center justify-center gap-1 transition active:scale-95 ${on ? 'text-brand-300' : 'text-ink-400'}`}>
              {on && <span className="absolute top-0 h-[2px] w-6 rounded-b bg-brand-400" />}
              <t.icon className="size-[21px]" strokeWidth={on ? 2.3 : 1.8} />
              <span className="text-[10.5px] font-semibold tracking-wide">{t.label}</span>
            </a>
          )
        })}
      </div>
    </nav>
  )
}

// ---- App layout: sidebar + search bar. ----

const NAV = [
  { label: 'Explore', to: href.explore(), icon: Compass, match: ['explore', 'project', 'release'] as Route['name'][] },
  { label: 'Live feed', to: href.feed(), icon: Radio, match: ['feed'] as Route['name'][] },
  { label: 'Leaderboard', to: href.leaderboard(), icon: Trophy, match: ['leaderboard'] as Route['name'][] },
]

function ShippingNow() {
  const feed = useApi<PageOf<Release>>('feed', { limit: 3 })
  const items = feed.data?.items ?? []
  if (!items.length) return null
  return (
    <div className="rounded-[12px] border border-brand-400/20 bg-brand-400/[0.035] p-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-brand-300">
          <LiveDot /> Shipping now
        </span>
        <a href={href.feed()} className="font-mono text-[10px] text-ink-400 hover:text-ink-100">
          ALL →
        </a>
      </div>
      <div className="space-y-1">
        {items.map((r) => (
          <a key={`${r.slug}/${r.n}`} href={href.release(r.slug, r.n)} className="flex items-center gap-2.5 rounded-[12px] p-1.5 transition hover:bg-white/[0.04]">
            <PixelAvatar seed={r.slug} size={34} rounded="rounded-[12px]" />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-ink-100">{r.projectName}</span>
              <span className="block truncate text-[11.5px] text-ink-400">
                <span className="font-mono">{r.version}</span> · {ago(r.at)}
              </span>
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}

function Sidebar({ route }: { route: Route }) {
  const { address } = useApp()
  const items = [...NAV]
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-white/[0.06] bg-ink-950/85 backdrop-blur-xl lg:flex">
      <div className="px-5 pt-5 pb-6">
        <Logo sub />
      </div>
      <nav className="space-y-1 px-3">
        {items.map((n) => {
          const on = n.match.includes(route.name)
          return (
            <a key={n.to} href={n.to} className={`flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-[14.5px] font-medium transition ${on ? 'bg-white/[0.06] text-ink-100 ring-1 ring-white/[0.08]' : 'text-ink-300 hover:bg-white/[0.03] hover:text-ink-100'}`}>
              <span className={`grid size-8 place-items-center rounded-[12px] ${on ? 'bg-brand-400 text-ink-950' : 'text-ink-300'}`}>
                <n.icon className="size-[17px]" />
              </span>
              {n.label}
            </a>
          )
        })}
        {address && (
          <a
            href={href.builder(address)}
            className={`flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-[14.5px] font-medium transition ${route.name === 'builder' && route.addr === address ? 'bg-ink-800 text-ink-100' : 'text-ink-300 hover:bg-white/[0.03] hover:text-ink-100'}`}
          >
            <span className={`grid size-8 place-items-center rounded-[12px] ${route.name === 'builder' && route.addr === address ? 'bg-brand-400 text-ink-950' : ''}`}>
              <UserRound className="size-[17px]" />
            </span>
            Your profile
          </a>
        )}
        <a href={href.new()} className={`flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-[14.5px] font-medium transition ${route.name === 'new' ? 'bg-ink-800 text-ink-100' : 'text-ink-300 hover:bg-white/[0.03] hover:text-ink-100'}`}>
          <span className={`grid size-8 place-items-center rounded-[12px] ${route.name === 'new' ? 'bg-brand-400 text-ink-950' : ''}`}>
            <Plus className="size-[17px]" />
          </span>
          Launch a project
        </a>
      </nav>
      <div className="mt-6 px-3">
        <ShippingNow />
      </div>
      <div className="mt-auto space-y-2 border-t border-white/[0.06] p-3">
        <a href={`${href.home()}`} className="flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-sm text-ink-400 hover:text-ink-100">
          How it works
        </a>
      </div>
    </aside>
  )
}

function SearchBar() {
  const [q, setQ] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  return (
    <form
      className="relative w-full max-w-md"
      onSubmit={(e) => {
        e.preventDefault()
        go(href.explore(undefined, q.trim()))
        ref.current?.blur()
      }}
    >
      <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
      <input ref={ref} className="input h-11 pr-10 pl-10" placeholder="Search projects and builders" value={q} onChange={(e) => setQ(e.target.value)} />
      <kbd className="absolute top-1/2 right-3 -translate-y-1/2 rounded-[8px] border border-white/10 px-1.5 font-mono text-[11px] text-ink-400">/</kbd>
    </form>
  )
}

export function AppFrame({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Backdrop />
      <Sidebar route={route} />
      <div className="relative z-10 lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-white/[0.05] bg-ink-950/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          <div className="flex h-14 items-center gap-3 px-4 sm:h-[68px] sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="hidden flex-1 sm:flex">
              <SearchBar />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <AskButton />
              <NetworkSwitch compact />
              <WalletButton />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1180px] px-4 pt-4 pb-10 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 lg:pb-24">{children}</main>
        <div className="pb-tabbar">
          <Footer compact />
        </div>
        <MobileTabs active={route.name} />
      </div>
    </div>
  )
}

export function Footer({ compact }: { compact?: boolean }) {
  const { net } = useApp()
  return (
    <footer className="border-t border-white/[0.06]">
      <div className={`mx-auto flex flex-col gap-6 px-4 py-8 sm:py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${compact ? 'max-w-[1180px] lg:px-8' : 'max-w-6xl'}`}>
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-ink-400">The public changelog for everything built on Gno.land. Every release is a transaction.</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-400">
          <a className="inline-flex items-center gap-1.5 hover:text-ink-100" href={`${net.gnoweb}/r/${net.realm.replace(/^gno\.land\/r\//, '')}`} target="_blank" rel="noreferrer">
            Realm on gnoweb <ExternalLink className="size-3.5" />
          </a>
          <a className="inline-flex items-center gap-1.5 hover:text-ink-100" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitBranch className="size-4" /> Source
          </a>
          <span className="font-mono text-xs leading-5 break-all">{net.realm}</span>
        </div>
      </div>
    </footer>
  )
}

export function Toasts() {
  const { toasts, dismiss } = useApp()
  return (
    <div className="pointer-events-none fixed right-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[90] lg:bottom-24 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex gap-3 rounded-[12px] border border-white/10 bg-ink-850/95 p-4 shadow-2xl backdrop-blur">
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

// Page is a plain wrapper inside AppFrame.
export function Page({ children }: { children: ReactNode }) {
  return <>{children}</>
}
