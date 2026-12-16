import { ArrowLeft, ArrowRight, BookOpen, Coins, Compass, Flame, MessageCircle, Rocket, Send, Sparkles, Wallet, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../lib/app'
import { REPO_URL } from '../lib/config'
import { href } from '../lib/router'

// ---------------------------------------------------------------------------
// Skipper: Shiplog's harbor captain. Greets first-time visitors with a short
// tour, then waits in the corner to answer questions from the Shiplog guide.
// ---------------------------------------------------------------------------

const ART = [
  '................',
  '.....WWWWWW.....',
  '....WWWWWWWW....',
  '...WWWWAAWWWW...',
  '...CCCCCCCCCC...',
  '..KKKKKKKKKKKK..',
  '...BBBBBBBBBB...',
  '..BBHBBBBBBBBB..',
  '..BBEEBBBBEEBB..',
  '..BBEEBBBBEEBB..',
  '..BPBBBMMBBBPB..',
  '..BBBBBBBBBBBB..',
  '...SBBBBBBBBS...',
  '....SSSSSSSS....',
  '....FF....FF....',
  '................',
]
const FILL: Record<string, string> = {
  W: '#f4f6f8',
  A: '#1be1ff',
  C: '#1be1ff',
  K: '#0b0c0e',
  B: '#2ad8f2',
  S: '#0a8fa6',
  H: '#c9fbff',
  E: '#05080a',
  P: '#ff8fb5',
  M: '#05080a',
  F: '#26272c',
}

export function SkipperArt({ size = 64, wave = false, className = '' }: { size?: number; wave?: boolean; className?: string }) {
  const cells = useMemo(() => {
    const out: { x: number; y: number; c: string; eye: boolean }[] = []
    ART.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && out.push({ x, y, c: FILL[ch], eye: ch === 'E' })))
    return out
  }, [])
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={`skipper-bob overflow-visible ${className}`} aria-hidden>
      {cells
        .filter((p) => !p.eye)
        .map((p, i) => (
          <rect key={i} x={p.x + 0.04} y={p.y + 0.04} width={0.92} height={0.92} rx={0.18} fill={p.c} />
        ))}
      <g className="skipper-blink" style={{ transformOrigin: '8px 8.9px' }}>
        {cells
          .filter((p) => p.eye)
          .map((p, i) => (
            <rect key={i} x={p.x + 0.04} y={p.y + 0.04} width={0.92} height={0.92} rx={0.18} fill={p.c} />
          ))}
      </g>
      {/* An arm that waves hello. */}
      <g className={wave ? 'skipper-wave' : ''} style={{ transformOrigin: '13.5px 10.5px' }}>
        <rect x={13.6} y={8.6} width={0.9} height={2} rx={0.3} fill="#2ad8f2" />
        <rect x={13.5} y={7.6} width={1.1} height={1.1} rx={0.4} fill="#f4f6f8" />
      </g>
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Knowledge: what Skipper knows. Keys are matched against the question.
// ---------------------------------------------------------------------------

const A = ({ to, children }: { to: string; children: ReactNode }) => (
  <a href={to} className="font-semibold text-brand-300 underline decoration-brand-400/40 underline-offset-2 hover:decoration-brand-300" target={to.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
    {children}
  </a>
)

type Entry = { id: string; q: string; keys: string[]; a: ReactNode; next?: string[] }

const KB: Entry[] = [
  {
    id: 'what',
    q: 'What is Shiplog?',
    keys: ['shiplog', 'explain', 'overview', 'purpose', 'changelog', 'what is shiplog', 'about shiplog', 'what does shiplog'],
    a: (
      <>
        Shiplog is the public changelog for everything built on Gno.land. Every release is a transaction: timestamped, signed by the builder and permanent. Projects build weekly streaks, share a roadmap and get
        tipped in GNOT, all on-chain.
      </>
    ),
    next: ['start', 'tips', 'cost'],
  },
  {
    id: 'start',
    q: 'How do I post my first release?',
    keys: ['post', 'release', 'start', 'begin', 'register', 'launch', 'create', 'first', 'add project', 'new project'],
    a: (
      <>
        1. Connect your Adena wallet (top right). 2. <A to={href.new()}>Launch a project</A>: pick a slug, name, tagline and category. 3. On your project page, press Ship: version, type, title and markdown
        notes. Each step is one transaction.
      </>
    ),
    next: ['wallet', 'cost', 'edit'],
  },
  {
    id: 'cost',
    q: 'What does it cost?',
    keys: ['cost', 'price', 'fee', 'fees', 'gas', 'free', 'pay', 'expensive', 'deposit'],
    a: (
      <>
        Shiplog takes nothing. Each transaction pays the network's gas, capped at 0.1 GNOT, plus a small storage deposit for the data it adds. Reading pages and the feed is free.
      </>
    ),
    next: ['tips', 'wallet'],
  },
  {
    id: 'tips',
    q: 'How do tips work?',
    keys: ['tip', 'tips', 'tipped', 'tipping', 'tipper', 'donate', 'donation', 'support', 'gnot', 'money', 'backing', 'send'],
    a: (
      <>
        Press Tip on a release or a project and choose an amount in GNOT. The realm forwards it to the project owner in the same transaction and keeps nothing. Projects run by a realm can't be tipped, since
        there's no person to pay.
      </>
    ),
    next: ['achievements', 'reactions'],
  },
  {
    id: 'streaks',
    q: 'How do streaks work?',
    keys: ['streak', 'streaks', 'week', 'weekly', 'flame', 'reset', 'consecutive'],
    a: (
      <>
        Your streak counts the weeks in a row (Monday to Sunday, UTC) with at least one release. It holds through the current week, and resets once a full week passes with nothing shipped. See the{' '}
        <A to={href.leaderboard()}>leaderboard</A>.
      </>
    ),
    next: ['achievements', 'start'],
  },
  {
    id: 'achievements',
    q: 'What achievements can I earn?',
    keys: ['achievement', 'achievements', 'badge', 'badges', 'unlock', 'earn', 'reward'],
    a: (
      <>
        Nine, all computed on-chain: Early Shipper (first 100 builders), First Ship, Regular (10 releases), Shipping Machine (50), On a Roll (4-week streak), Unstoppable (12 weeks), Crowd Favorite (100
        reactions), Backed (a first tip received) and Patron (tipped another builder).
      </>
    ),
    next: ['streaks', 'tips'],
  },
  {
    id: 'reactions',
    q: 'How do reactions work?',
    keys: ['reaction', 'reactions', 'react', 'like', 'emoji', 'rocket', 'heart', 'fire', 'clap', 'eyes'],
    a: <>Five reactions: 🚀 🔥 👏 ❤️ 👀. Each wallet can add each one once per release; press again to take it back. Reactions are transactions too, so they're real votes.</>,
    next: ['tips', 'achievements'],
  },
  {
    id: 'verified',
    q: 'What is a realm-verified release?',
    keys: ['verified', 'realm-verified', 'realm', 'realms', 'code', 'init', 'shipbot', 'badge', 'automatic', 'contract'],
    a: (
      <>
        A realm can register itself and post its own releases from its code, for example in <code className="text-brand-300">init()</code>. Only that realm can post to its project, so the badge can't be faked.
        Shipbot is the example.
      </>
    ),
    next: ['api', 'start'],
  },
  {
    id: 'wallet',
    q: 'Which wallet do I need?',
    keys: ['wallet', 'adena', 'connect', 'login', 'sign', 'account', 'metamask', 'keplr'],
    a: (
      <>
        <A to="https://www.adena.app">Adena</A>, the Gno.land wallet. Install the extension, create or import an account, then press Connect. You only need it to post, react or tip; browsing needs nothing.
      </>
    ),
    next: ['networks', 'cost'],
  },
  {
    id: 'networks',
    q: 'Is it on mainnet or testnet?',
    keys: ['network', 'networks', 'mainnet', 'testnet', 'local', 'chain', 'onyx', 'gnoland-1', 'switch'],
    a: <>Both. Use the network switch in the header to move between mainnet, testnet and a local chain. Each network has its own projects and history.</>,
    next: ['wallet', 'start'],
  },
  {
    id: 'edit',
    q: 'Can I edit or delete a release?',
    keys: ['edit', 'delete', 'remove', 'change', 'update', 'mistake', 'undo', 'permanent', 'fix typo'],
    a: (
      <>
        No: releases are permanent, which is what makes the log trustworthy. Ship a new version to correct one. You can still edit the project's name, tagline, link and category, and manage its roadmap.
      </>
    ),
    next: ['team', 'roadmap'],
  },
  {
    id: 'team',
    q: 'Can my team post releases?',
    keys: ['team', 'maintainer', 'maintainers', 'collaborator', 'owner', 'ownership', 'transfer', 'member'],
    a: <>Yes. The owner can add maintainers who can ship and manage the roadmap, and can transfer ownership to another address. Find both under Edit on your project page.</>,
    next: ['roadmap', 'start'],
  },
  {
    id: 'roadmap',
    q: 'What is the public roadmap?',
    keys: ['roadmap', 'plan', 'planned', 'todo', 'upcoming', 'next'],
    a: <>Each project can list what's coming next. When you ship it, mark the item done with the release that delivered it, so fans see promises turn into releases.</>,
    next: ['start', 'team'],
  },
  {
    id: 'api',
    q: 'Is there an API for developers?',
    keys: ['api', 'json', 'developer', 'developers', 'integrate', 'query', 'data', 'bot', 'gnoweb', 'render'],
    a: (
      <>
        Yes, read-only JSON straight from the realm: stats, projects, releases, the feed and builders, under <code className="text-brand-300">api/…</code> paths. The same data also renders as pages in gnoweb.
        See the <A to={REPO_URL}>README</A>.
      </>
    ),
    next: ['verified', 'open'],
  },
  {
    id: 'open',
    q: 'Is Shiplog open source?',
    keys: ['open source', 'github', 'source', 'repo', 'code', 'license', 'contribute'],
    a: (
      <>
        Yes, MIT licensed. The realm, the example Shipbot realm and this web app are on <A to={REPO_URL}>GitHub</A>.
      </>
    ),
    next: ['api', 'what'],
  },
  {
    id: 'harbor',
    q: 'What is the 3D harbor?',
    keys: ['3d', 'harbor', 'town', 'city', 'world', 'mascot', 'mascots', 'boat', 'animation', 'background'],
    a: (
      <>
        It's Shiplog's live data as a port town. Each project runs a shipyard with its pixel mascot, the latest release launches down the slipway, coins fly from the vault to tipped builders, and Shipbot runs
        the realm factory. I'm Skipper, the harbor captain.
      </>
    ),
    next: ['what', 'verified'],
  },
]

KB.push({
  id: 'skipper',
  q: 'Who are you?',
  keys: ['who are you', 'skipper', 'your name', 'assistant', 'chatbot', 'bot', 'help', 'hello', 'hi', 'hey', 'ahoy'],
  a: (
    <>
      I'm Skipper, Shiplog's harbor captain. I answer questions from the Shiplog guide: what it is, how to ship, fees, tips, streaks and more. I can also replay the welcome tour (the book icon above).
    </>
  ),
  next: ['what', 'start', 'cost'],
})

const SUGGESTED = ['what', 'start', 'tips', 'streaks']
const byId = (id: string) => KB.find((e) => e.id === id)!

// Common words count less than topic words, so "how much does it cost to
// post" is about cost, not about posting.
const WEAK = new Set(['post', 'release', 'add', 'create', 'send', 'new', 'first', 'code', 'change', 'update', 'support', 'data', 'next', 'plan', 'start', 'begin', 'ship', 'realm', 'source', 'remove', 'money', 'like'])

function answer(query: string): Entry | null {
  const text = ' ' + query.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ') + ' '
  const words = text.split(/\s+/).filter((w) => w.length > 1)
  let best: Entry | null = null
  let top = 0
  for (const e of KB) {
    let score = 0
    for (const k of e.keys) {
      if (k.includes(' ')) {
        if (text.includes(` ${k} `) || text.includes(k)) score += 3
      } else if (words.some((w) => w === k || (k.length >= 4 && w.startsWith(k)) || (w.length >= 5 && k.startsWith(w)))) score += WEAK.has(k) ? 1 : 2
    }
    if (score > top) {
      top = score
      best = e
    }
  }
  return top >= 2 ? best : null
}

// ---------------------------------------------------------------------------
// Welcome tour
// ---------------------------------------------------------------------------

const SEEN = 'shiplog.welcomed'
const TOUR_EVENT = 'skipper:tour'
// Anything can open the chat, like the phone header's Skipper button.
export const ASK_EVENT = 'skipper:ask'
export const askSkipper = () => window.dispatchEvent(new Event(ASK_EVENT))

const STEPS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Sparkles />, title: "Ahoy! I'm Skipper.", body: 'Welcome to Shiplog, the public changelog for everything built on Gno.land. Let me show you around in four quick stops.' },
  { icon: <Rocket />, title: 'Ship in public', body: 'Register your project, then post each release: version, type and notes. Every release is a transaction, timestamped and signed, so nobody can fake or rewrite it.' },
  { icon: <Flame />, title: 'Keep the flame', body: 'Ship at least once a week to grow your streak. Achievements unlock on-chain as your record grows, and the best streaks top the leaderboard.' },
  { icon: <Coins />, title: 'Get backed', body: 'Fans react to your releases and tip you in GNOT. Tips pass through the realm straight to you in the same transaction. Shiplog never keeps a coin.' },
]

function Welcome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0)
  const { address, connect } = useApp()
  const last = step === STEPS.length
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    setStep(0)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'ArrowRight') setStep((s) => Math.min(STEPS.length, s + 1))
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])
  if (!open) return null
  const s = STEPS[step]
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Welcome to Shiplog">
      <div className="animate-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-fade-up relative w-full max-w-[620px] overflow-hidden rounded-[28px] border border-white/10 bg-ink-950/90 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(27_225_255/0.08)] backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/70 to-transparent" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[480px] -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl" />
        <button onClick={onClose} className="absolute top-4 right-4 z-10 grid size-9 place-items-center rounded-full text-ink-400 transition hover:bg-white/[0.06] hover:text-ink-100" aria-label="Close">
          <X className="size-4" />
        </button>

        <div className="relative grid gap-6 p-7 sm:grid-cols-[150px_1fr] sm:p-9">
          <div className="flex flex-col items-center justify-center">
            <div className="relative grid size-[132px] place-items-center rounded-[28px] border border-brand-400/20 bg-[radial-gradient(circle_at_50%_40%,rgb(27_225_255/0.22),rgb(6_6_7/0.9)_70%)]">
              <SkipperArt size={104} wave={step === 0 || last} />
            </div>
            <div className="mt-3 font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">Skipper · guide</div>
          </div>

          <div className="min-h-[220px]" key={step}>
            {!last ? (
              <div className="animate-fade-up">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-[12px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/20 [&_svg]:size-[18px]">{s.icon}</span>
                  <span className="font-mono text-[11px] tracking-[0.18em] text-brand-300 uppercase">
                    {step + 1} / {STEPS.length + 1}
                  </span>
                </div>
                <h2 className="display mt-5 text-[30px] leading-[0.95]">{s.title}</h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-ink-200">{s.body}</p>
              </div>
            ) : (
              <div className="animate-fade-up">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-[12px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/20">
                    <Compass className="size-[18px]" />
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.18em] text-brand-300 uppercase">
                    {STEPS.length + 1} / {STEPS.length + 1}
                  </span>
                </div>
                <h2 className="display mt-5 text-[30px] leading-[0.95]">Set sail</h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-ink-200">Where to first? I'm in the corner if you have questions.</p>
                <div className="mt-5 grid gap-2">
                  {[
                    { to: href.explore(), icon: <Compass className="size-4" />, t: 'Explore projects', s: 'See who is shipping on Gno.land' },
                    { to: href.new(), icon: <Rocket className="size-4" />, t: 'Launch your project', s: 'Register in one transaction' },
                  ].map((o) => (
                    <a key={o.t} href={o.to} onClick={onClose} className="group flex items-center gap-3 rounded-[14px] border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition hover:border-brand-400/40">
                      <span className="text-brand-400">{o.icon}</span>
                      <span className="flex-1">
                        <span className="block text-[14px] font-semibold">{o.t}</span>
                        <span className="block text-[12.5px] text-ink-400">{o.s}</span>
                      </span>
                      <ArrowRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-400" />
                    </a>
                  ))}
                  {!address && (
                    <button onClick={() => void connect().then(() => onClose())} className="group flex items-center gap-3 rounded-[14px] border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-left transition hover:border-brand-400/40">
                      <span className="text-brand-400">
                        <Wallet className="size-4" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-[14px] font-semibold">Connect Adena</span>
                        <span className="block text-[12.5px] text-ink-400">To post, react and tip</span>
                      </span>
                      <ArrowRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-400" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/[0.06] px-7 py-5 sm:px-9">
          <div className="flex gap-1.5">
            {Array.from({ length: STEPS.length + 1 }, (_, i) => (
              <button key={i} onClick={() => setStep(i)} aria-label={`Step ${i + 1}`} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-7 bg-brand-400' : 'w-1.5 bg-white/20 hover:bg-white/40'}`} />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button onClick={() => setStep(step - 1)} className="btn-ghost h-10 px-3.5" aria-label="Back">
                <ArrowLeft className="size-4" />
              </button>
            ) : (
              <button onClick={onClose} className="h-10 px-3 text-[13.5px] font-semibold text-ink-400 transition hover:text-ink-100">
                Skip tour
              </button>
            )}
            {!last ? (
              <button onClick={() => setStep(step + 1)} className="btn-primary h-10 px-4">
                {step === 0 ? "Let's go" : 'Next'} <ArrowRight className="size-4" />
              </button>
            ) : (
              <button onClick={onClose} className="btn-primary h-10 px-4">
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Assistant: a launcher in the corner and a Q&A panel.
// ---------------------------------------------------------------------------

type Msg = { from: 'bot' | 'me'; body: ReactNode; next?: string[] }

function Assistant({ onTour }: { onTour: () => void }) {
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'bot', body: <>Ahoy! I'm Skipper. Ask me anything about Shiplog, or pick a question below.</>, next: SUGGESTED },
  ])
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (localStorage.getItem('shiplog.asked')) return
    const t = setTimeout(() => setHint(true), 9000)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    const f = () => setOpen((o) => !o)
    window.addEventListener(ASK_EVENT, f)
    return () => window.removeEventListener(ASK_EVENT, f)
  }, [])
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing])
  useEffect(() => {
    if (!open) return
    setHint(false)
    localStorage.setItem('shiplog.asked', '1')
    setTimeout(() => input.current?.focus(), 50)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  const ask = (q: string, id?: string) => {
    const question = q.trim()
    if (!question || typing) return
    setMsgs((m) => [...m, { from: 'me', body: question }])
    setText('')
    setTyping(true)
    setTimeout(() => {
      const e = id ? byId(id) : answer(question)
      setMsgs((m) => [
        ...m,
        e
          ? { from: 'bot', body: e.a, next: e.next }
          : {
              from: 'bot',
              body: (
                <>
                  I don't have that one in my log yet. Try one of these, or read the <A to={REPO_URL}>README</A>.
                </>
              ),
              next: ['what', 'start', 'cost', 'tips'],
            },
      ])
      setTyping(false)
    }, 550)
  }

  const lastNext = [...msgs].reverse().find((m) => m.from === 'bot')?.next ?? []

  return (
    <>
      {open && (
        <div
          className="animate-fade-up fixed right-4 bottom-24 z-[70] flex h-[min(600px,calc(100svh-8rem))] w-[min(400px,calc(100vw-2rem))] max-lg:inset-x-3 max-lg:bottom-[calc(74px+env(safe-area-inset-bottom))] max-lg:h-[min(600px,calc(100svh-150px))] max-lg:w-auto flex-col overflow-hidden rounded-[24px] border border-white/10 bg-ink-950/92 shadow-[0_30px_90px_-20px_rgb(0_0_0/0.9)] backdrop-blur-2xl"
          role="dialog"
          aria-label="Ask Skipper"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/70 to-transparent" />
          <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-4">
            <div className="grid size-11 place-items-center rounded-[14px] border border-brand-400/20 bg-[radial-gradient(circle_at_50%_40%,rgb(27_225_255/0.2),rgb(6_6_7)_75%)]">
              <SkipperArt size={34} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="display-sm text-[16px] leading-tight">Skipper</div>
              <div className="flex items-center gap-1.5 text-[12px] text-ink-400">
                <span className="size-1.5 rounded-full bg-emerald-400" /> Answers from the Shiplog guide
              </div>
            </div>
            <button onClick={onTour} className="grid size-9 place-items-center rounded-full text-ink-400 transition hover:bg-white/[0.06] hover:text-ink-100" title="Replay the welcome tour" aria-label="Replay the welcome tour">
              <BookOpen className="size-4" />
            </button>
            <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full text-ink-400 transition hover:bg-white/[0.06] hover:text-ink-100" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>

          <div ref={list} className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
            {msgs.map((m, i) =>
              m.from === 'bot' ? (
                <div key={i} className="flex gap-2.5">
                  <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px] bg-ink-850 ring-1 ring-white/10">
                    <SkipperArt size={20} className="!animate-none" />
                  </div>
                  <div data-msg="bot" className="max-w-[85%] rounded-[16px] rounded-tl-[6px] border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-[14px] leading-relaxed text-ink-100">{m.body}</div>
                </div>
              ) : (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[85%] rounded-[16px] rounded-tr-[6px] bg-brand-400 px-4 py-2.5 text-[14px] font-medium text-ink-950">{m.body}</div>
                </div>
              ),
            )}
            {typing && (
              <div className="flex gap-2.5">
                <div className="grid size-7 place-items-center rounded-[9px] bg-ink-850 ring-1 ring-white/10">
                  <SkipperArt size={20} className="!animate-none" />
                </div>
                <div className="flex items-center gap-1 rounded-[16px] rounded-tl-[6px] border border-white/[0.07] bg-white/[0.04] px-4 py-3.5">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-brand-300" style={{ animationDelay: `${d * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {!typing && lastNext.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 pl-[38px]">
                {lastNext.map((id) => (
                  <button
                    key={id}
                    onClick={() => ask(byId(id).q, id)}
                    className="rounded-full border border-brand-400/25 bg-brand-400/[0.06] px-3 py-1.5 text-[12.5px] font-medium text-brand-200 transition hover:border-brand-400/60 hover:bg-brand-400/12"
                  >
                    {byId(id).q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask(text)
            }}
            className="flex items-center gap-2 border-t border-white/[0.06] p-3"
          >
            <input
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask about tips, streaks, fees…"
              maxLength={200}
              className="h-11 flex-1 rounded-[14px] border border-white/10 bg-ink-900 px-4 text-[14px] text-ink-100 outline-none placeholder:text-ink-400 focus:border-brand-400/50"
              aria-label="Your question"
            />
            <button type="submit" disabled={!text.trim() || typing} className="btn-primary size-11 rounded-[14px] p-0" aria-label="Send">
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}

      {hint && !open && (
        <button
          onClick={() => setOpen(true)}
          className="animate-fade-up fixed right-[5.5rem] bottom-7 z-[70] rounded-[16px] rounded-br-[6px] border border-white/10 bg-ink-950/90 px-4 py-2.5 text-left shadow-2xl backdrop-blur-xl max-sm:hidden"
        >
          <span className="block text-[13.5px] font-semibold text-ink-100">Questions? Ask Skipper</span>
          <span className="block text-[12px] text-ink-400">Fees, tips, streaks and more</span>
        </button>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className="group fixed right-4 bottom-4 z-[70] grid size-[60px] place-items-center rounded-[20px] max-lg:hidden border border-brand-400/30 bg-ink-950/85 shadow-[0_16px_40px_-12px_rgb(27_225_255/0.45)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-brand-400/70"
        aria-label={open ? 'Close Skipper' : 'Ask Skipper'}
        aria-expanded={open}
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-[20px] border border-brand-400/30 [animation-duration:2.6s]" />}
        {open ? <X className="size-5 text-ink-100" /> : <SkipperArt size={42} />}
        {!open && (
          <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-brand-400 text-ink-950">
            <MessageCircle className="size-3" />
          </span>
        )}
      </button>
    </>
  )
}

export function Skipper() {
  const [tour, setTour] = useState(false)
  useEffect(() => {
    const show = () => setTour(true)
    window.addEventListener(TOUR_EVENT, show)
    let t: ReturnType<typeof setTimeout> | undefined
    if (!localStorage.getItem(SEEN)) t = setTimeout(show, 1600)
    return () => {
      window.removeEventListener(TOUR_EVENT, show)
      if (t) clearTimeout(t)
    }
  }, [])
  const close = () => {
    localStorage.setItem(SEEN, '1')
    setTour(false)
  }
  return (
    <>
      <Welcome open={tour} onClose={close} />
      <Assistant onTour={() => setTour(true)} />
    </>
  )
}
