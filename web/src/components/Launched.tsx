import { ArrowRight, Check, Copy, ExternalLink, Rocket, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../lib/app'
import { CATEGORY_LABEL } from '../lib/format'
import { gnowebUrl, setShipNext } from '../lib/fresh'
import { go, href } from '../lib/router'
import { PixelCover } from './Pixel'
import { Spinner } from './ui'

export type LaunchPhase = 'confirming' | 'live' | 'slow'

export interface Launch {
  slug: string
  name: string
  tagline: string
  category: string
}

// Confetti: a quiet shower of pixel squares, cyan and white.
export function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 9) * 0.12,
        dur: 1.6 + ((i * 13) % 10) / 10,
        size: 4 + (i % 3) * 2,
        drift: ((i * 29) % 40) - 20,
        color: i % 4 === 0 ? 'bg-white' : i % 5 === 0 ? 'bg-brand-200' : 'bg-brand-400',
      })),
    [],
  )
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className={`launch-bit absolute -top-3 rounded-[1px] opacity-0 ${b.color}`}
          style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, ['--drift' as string]: `${b.drift}px` }}
        />
      ))}
    </div>
  )
}

function StepRow({ state, label, sub }: { state: 'done' | 'active' | 'todo'; label: string; sub: string }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-[8px] ${
          state === 'done' ? 'bg-brand-400 text-ink-950' : state === 'active' ? 'text-brand-400 ring-1 ring-brand-400/40' : 'text-ink-400 ring-1 ring-white/10'
        }`}
      >
        {state === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : state === 'active' ? <Spinner className="size-3.5" /> : <span className="size-1.5 rounded-[2px] bg-current" />}
      </span>
      <span>
        <span className={`block text-[14px] font-semibold ${state === 'todo' ? 'text-ink-400' : 'text-ink-100'}`}>{label}</span>
        <span className="block text-[12.5px] text-ink-400">{sub}</span>
      </span>
    </li>
  )
}

export function LaunchedModal({ launch, phase, onClose }: { launch: Launch | null; phase: LaunchPhase; onClose(): void }) {
  const { net } = useApp()
  const [copied, setCopied] = useState(false)
  const live = phase !== 'confirming'

  useEffect(() => {
    if (!launch) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && live && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [launch, live, onClose])

  if (!launch) return null
  const url = `${location.origin}${location.pathname}${href.project(launch.slug)}`
  const copy = async () => {
    await navigator.clipboard?.writeText(url).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal aria-label={live ? `${launch.name} is live` : 'Registering project'}>
      <div className="animate-fade-in absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => live && onClose()} />
      <div className="animate-fade-up relative w-full overflow-hidden rounded-t-[26px] pb-[env(safe-area-inset-bottom)] sm:pb-0 border border-white/10 bg-ink-900 shadow-[0_40px_120px_-30px_rgb(0_0_0/1)] sm:max-w-[500px] sm:rounded-[26px]">
        <div className="relative">
          <PixelCover seed={launch.slug} px={150} className={`aspect-[16/8] transition duration-700 ${live ? '' : 'opacity-40 grayscale'}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/30 to-transparent" />
          {phase === 'live' && <Confetti />}
          <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-[9px] border border-white/10 bg-ink-950/80 px-2.5 py-1 font-mono text-[10.5px] tracking-[0.18em] text-ink-200 uppercase backdrop-blur">
            <span className={`size-1.5 rounded-[1px] ${live ? 'bg-brand-400' : 'animate-pulse bg-ink-400'}`} />
            {live ? `Live on ${net.label}` : 'Confirming'}
          </span>
          {live && (
            <button onClick={onClose} className="absolute top-3.5 right-3.5 grid size-8 place-items-center rounded-[9px] border border-white/10 bg-ink-950/80 text-ink-300 backdrop-blur hover:text-ink-100" aria-label="Close">
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="relative -mt-10 px-6 pb-6 sm:px-8 sm:pb-8">
          <div className="font-mono text-[10.5px] tracking-[0.2em] text-brand-400 uppercase">{CATEGORY_LABEL[launch.category] ?? launch.category} · #/p/{launch.slug}</div>
          <h2 className="display mt-2.5 text-[clamp(2rem,7vw,2.6rem)]">{live ? 'You’re live.' : 'Launching…'}</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-300">
            {live ? (
              <>
                <span className="font-semibold text-ink-100">{launch.name}</span> is registered on-chain. Its page, releases and streak now live in the realm, signed by you.
                {phase === 'slow' && ' The node is still catching up, so give the page a few seconds to appear.'}
              </>
            ) : (
              <>Hold on while the block lands and the realm starts serving {launch.name}.</>
            )}
          </p>

          <ol className="mt-6 space-y-3.5 rounded-[16px] border border-white/[0.06] bg-ink-950/60 p-4">
            <StepRow state="done" label="Signed in Adena" sub="Your wallet approved the Register call" />
            <StepRow state="done" label="Included in a block" sub={`Committed on ${net.chainId}`} />
            <StepRow state={live ? 'done' : 'active'} label="Served by the realm" sub={live ? 'Your project page is ready' : 'Waiting for the node to index it…'} />
          </ol>

          {live && (
            <div className="animate-fade-up mt-6 space-y-2.5">
              <button
                className="btn-primary h-12 w-full"
                onClick={() => {
                  setShipNext(launch.slug)
                  onClose()
                  go(href.project(launch.slug))
                }}
              >
                <Rocket className="size-4" /> Ship your first release
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  className="btn-ghost"
                  onClick={() => {
                    onClose()
                    go(href.project(launch.slug))
                  }}
                >
                  View project <ArrowRight className="size-4" />
                </button>
                <button className="btn-ghost" onClick={copy}>
                  {copied ? <Check className="size-4 text-brand-400" /> : <Copy className="size-4" />} {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
              {net.id !== 'local' && (
                <a href={gnowebUrl(net, `p/${launch.slug}`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 pt-2 text-[12.5px] text-ink-400 hover:text-ink-100">
                  See it on gnoweb <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
