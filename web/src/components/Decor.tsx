import { ArrowRight, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

// SectionHead: numbered eyebrow, two-tone display title, description on the right.
export function SectionHead({ n, kicker, title, accent, body, id }: { n?: string; kicker: string; title: string; accent?: string; body?: ReactNode; id?: string }) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="eyebrow rule">
        {n ? `${n} · ${kicker}` : kicker}
      </div>
      <div className="mt-6 grid items-end gap-6 lg:grid-cols-[1.25fr_1fr]">
        <h2 className="display text-[clamp(2.2rem,5vw,3.4rem)]">
          {title} {accent && <span className="hl">{accent}</span>}
        </h2>
        {body && <p className="max-w-lg pb-1 text-[16px] leading-relaxed text-ink-300">{body}</p>}
      </div>
    </div>
  )
}

// NextChip: the bracketed "next section" card.
export function NextChip({ n, kicker, title, to, icon }: { n?: string; kicker: string; title: string; to: string; icon: ReactNode }) {
  return (
    <div className="flex justify-end">
      <a href={to} className="brackets group flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-ink-850 py-2.5 pr-4 pl-2.5 transition hover:border-brand-400/30">
        <span className="grid size-10 place-items-center rounded-[10px] bg-ink-950 text-brand-400 ring-1 ring-white/[0.08]">{icon}</span>
        <span>
          <span className="block font-mono text-[10px] tracking-[0.2em] text-brand-400 uppercase">{n ? `${n} · ${kicker}` : kicker}</span>
          <span className="display-sm block text-[15px]">{title}</span>
        </span>
        <ChevronDown className="ml-3 size-4 text-ink-400 transition group-hover:translate-y-0.5 group-hover:text-brand-400" />
      </a>
    </div>
  )
}

// Tape: a gold ticker that scrolls forever.
export function Tape({ items }: { items: ReactNode[] }) {
  if (!items.length) return null
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-3 px-5 whitespace-nowrap">
          <ArrowRight className="size-4 opacity-60" />
          {it}
        </span>
      ))}
    </div>
  )
  return (
    <div className="tape relative -rotate-[0.6deg] overflow-hidden rounded-[10px] py-3 text-ink-950">
      <div className="animate-marquee flex w-max hover:[animation-play-state:paused]">
        {row('a')}
        {row('b')}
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
