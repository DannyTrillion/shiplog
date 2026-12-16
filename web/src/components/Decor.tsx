import { ChevronDown, Coins } from 'lucide-react'
import type { ReactNode } from 'react'
import { KIND_STYLE, ago, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Release } from '../lib/types'
import { PixelAvatar } from './Pixel'

// SectionHead: numbered eyebrow with a running count, two-tone display title,
// the description on the right and a row of key facts under it.
export function SectionHead({
  n,
  of,
  kicker,
  title,
  accent,
  body,
  facts,
  id,
}: {
  n?: string
  of?: string
  kicker: string
  title: string
  accent?: string
  body?: ReactNode
  facts?: string[]
  id?: string
}) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.22em] text-ink-100 uppercase">
        <span className="size-2 rounded-[2px] bg-brand-400 shadow-[0_0_10px_rgb(27_225_255/0.8)]" />
        <span>{n ? `${n} · ${kicker}` : kicker}</span>
        <span className="h-px flex-1 bg-gradient-to-r from-white/20 via-white/10 to-transparent" />
        {n && of && (
          <span className="text-ink-400">
            <span className="text-brand-300">{n}</span> / {of}
          </span>
        )}
      </div>
      <div className="mt-7 grid items-end gap-6 lg:grid-cols-[1.25fr_1fr]">
        <h2 className="display text-[clamp(2.2rem,5vw,3.4rem)]">
          {title} {accent && <span className="hl">{accent}</span>}
        </h2>
        <div className="pb-1">
          {body && <p className="max-w-lg text-[16px] leading-relaxed text-ink-300">{body}</p>}
          {facts && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {facts.map((f) => (
                <span key={f} className="flex items-center gap-2 rounded-[8px] border border-white/[0.1] bg-ink-950/70 px-2.5 py-1 font-mono text-[11px] text-ink-200 backdrop-blur">
                  <span className="size-1 rotate-45 bg-brand-400" />
                  {f}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// NextChip: the bracketed "next section" card.
export function NextChip({ n, kicker, title, to, icon }: { n?: string; kicker: string; title: string; to: string; icon: ReactNode }) {
  return (
    <div className="flex justify-end">
      <a href={to} className="brackets group flex items-center gap-3 rounded-[12px] border border-white/[0.08] bg-ink-850 py-2.5 pr-4 pl-2.5 transition hover:border-brand-400/30">
        <span className="grid size-10 place-items-center rounded-[12px] bg-ink-950 text-brand-400 ring-1 ring-white/[0.08]">{icon}</span>
        <span>
          <span className="block font-mono text-[10px] tracking-[0.2em] text-brand-400 uppercase">{n ? `${n} · ${kicker}` : kicker}</span>
          <span className="display-sm block text-[15px]">{title}</span>
        </span>
        <ChevronDown className="ml-3 size-4 text-ink-400 transition group-hover:translate-y-0.5 group-hover:text-brand-400" />
      </a>
    </div>
  )
}

// Ticker: the live rail. Every release (and its tips) as a chip, scrolling
// forever behind a pinned LIVE block. `bleed` runs it edge to edge.
export function Ticker({ releases, bleed = false, label = 'On-chain' }: { releases: Release[]; bleed?: boolean; label?: string }) {
  if (!releases.length) return null
  // Repeat short feeds so one row is always wider than the screen.
  const list = Array.from({ length: Math.ceil(10 / releases.length) }, () => releases).flat()
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 'b'}>
      {list.map((r, i) => (
        <span key={i} className="flex items-center">
          <a
            href={href.release(r.slug, r.n)}
            tabIndex={k === 'b' ? -1 : undefined}
            className="group flex items-center gap-2.5 rounded-[12px] border border-white/[0.07] bg-white/[0.03] py-1.5 pr-3 pl-1.5 whitespace-nowrap transition hover:border-brand-400/45 hover:bg-brand-400/[0.06]"
          >
            <PixelAvatar seed={r.slug} size={28} rounded="rounded-[8px]" />
            <span className="text-[13px] font-semibold text-ink-100 group-hover:text-white">{r.projectName}</span>
            <span className="rounded-[2px] bg-brand-400/10 px-1.5 py-px font-mono text-[11px] text-brand-300 ring-1 ring-brand-400/25">{r.version}</span>
            <span className="font-mono text-[10px] tracking-[0.14em] text-ink-400 uppercase">
              {KIND_STYLE[r.kind]?.label ?? r.kind} · {ago(r.at)}
            </span>
            {r.tips > 0 && (
              <span className="flex items-center gap-1 rounded-[2px] bg-white/[0.05] px-1.5 py-px font-mono text-[11px] text-ink-100">
                <Coins className="size-3 text-brand-400" />
                {gnot(r.tips)} GNOT
              </span>
            )}
          </a>
          <span className="mx-3 size-1 rotate-45 bg-brand-400/50" />
        </span>
      ))}
    </div>
  )
  return (
    <div className={`relative overflow-hidden border-white/[0.08] bg-ink-950/75 backdrop-blur-xl ${bleed ? 'border-y' : 'rounded-[14px] border'}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <div className="flex items-stretch">
        <div className={`relative z-10 flex shrink-0 items-center gap-3 border-r border-white/[0.08] bg-ink-950/90 pr-5 ${bleed ? 'pl-[max(1rem,calc((100vw-72rem)/2+1.5rem))]' : 'pl-4'}`}>
          <LiveDot />
          <div className="leading-none">
            <div className="display-sm text-[15px] tracking-[0.04em]">LIVE</div>
            <div className="mt-1 font-mono text-[9.5px] tracking-[0.18em] text-ink-400 uppercase max-sm:hidden">{label}</div>
          </div>
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_4%,black_92%,transparent)]">
          <div className="animate-marquee flex w-max py-2.5 hover:[animation-play-state:paused]" style={{ animationDuration: `${list.length * 6}s` }}>
            {row('a')}
            {row('b')}
          </div>
        </div>
      </div>
    </div>
  )
}

// Segments: a row of small blocks, filled up to `value` (like a progress meter).
export function Segments({ value, total = 12, tone = 'gold' }: { value: number; total?: number; tone?: 'gold' | 'ember' | 'mint' }) {
  const on = tone === 'gold' ? 'bg-brand-400' : tone === 'ember' ? 'bg-ember' : 'bg-emerald-400'
  return (
    <div className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2.5 flex-1 rounded-[2px] ${i < value ? on : 'bg-white/[0.08]'}`} />
      ))}
    </div>
  )
}

export function LiveDot({ className = '' }: { className?: string }) {
  return (
    <span className={`relative flex size-2 ${className}`}>
      <span className="absolute inset-0 animate-ping rounded-[2px] bg-brand-400/70" />
      <span className="relative size-2 rounded-[2px] bg-brand-400" />
    </span>
  )
}
