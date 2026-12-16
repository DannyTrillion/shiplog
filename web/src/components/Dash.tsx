import type { ReactNode } from 'react'
import { useApi } from '../lib/app'
import { compact, gnot } from '../lib/format'
import type { Stats } from '../lib/types'
import { LiveDot } from './Decor'

// Backdrop: the quiet texture behind every app page. A fine dot field that
// fades out from the top, two soft pools of light, and a whisper of grain.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

export function Backdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_65%_-5%,rgb(27_225_255/0.07),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(45%_40%_at_0%_100%,rgb(255_255_255/0.025),transparent_70%)]" />
      <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black,rgb(0_0_0/0.4)_60%,rgb(0_0_0/0.3))] [background-image:radial-gradient(rgb(255_255_255/0.065)_1px,transparent_1.3px)] [background-size:26px_26px]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/25 to-transparent" />
      <div className="absolute inset-0 opacity-[0.045] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  )
}

// Glow: the lit corner used inside page heads and hero panels.
export function Glow({ className = '' }: { className?: string }) {
  return (
    <>
      <div className={`pointer-events-none absolute -top-40 -right-20 h-[420px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgb(27_225_255/0.05),transparent)] ${className}`} />
      <div className="dots pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_80%_at_85%_0%,black,transparent)]" />
    </>
  )
}

export function PageHead({
  icon,
  eyebrow,
  title,
  accent,
  sub,
  right,
  children,
}: {
  icon: ReactNode
  eyebrow: string
  title: string
  accent?: string
  sub?: ReactNode
  right?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="stage animate-fade-up p-6 sm:p-8 lg:p-10">
      <Glow />
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/25 [&_svg]:size-5">{icon}</span>
            <span className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-300 uppercase">
              <LiveDot /> {eyebrow}
            </span>
          </div>
          <h1 className="display mt-6 text-[clamp(2.4rem,5vw,3.7rem)]">
            {title} {accent && <span className="hl">{accent}</span>}
          </h1>
          {sub && <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-ink-300">{sub}</p>}
        </div>
        {right}
      </div>
      {children && <div className="relative">{children}</div>}
    </section>
  )
}

export function Metric({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: boolean }) {
  return (
    <div className={`min-w-0 rounded-[14px] border px-4 py-3.5 ${accent ? 'border-brand-400/20 bg-brand-400/[0.04]' : 'border-white/[0.06] bg-ink-950/60'}`}>
      <div className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">{label}</div>
      <div className={`display-sm mt-2 truncate text-[26px] leading-none tabular-nums ${accent ? 'text-brand-400' : 'text-ink-100'}`}>{value}</div>
      {sub && <div className="mt-1.5 truncate text-[12px] text-ink-400">{sub}</div>}
    </div>
  )
}

export function useStats() {
  return useApi<Stats>('stats').data
}

// NetworkMetrics: the four headline numbers, read live from the realm.
export function NetworkMetrics({ className = '' }: { className?: string }) {
  const s = useStats()
  const v = (n?: number) => (n === undefined ? '—' : compact(n))
  return (
    <div className={`grid grid-cols-2 gap-2.5 md:grid-cols-4 ${className}`}>
      <Metric label="Projects" value={v(s?.projects)} sub="registered on-chain" />
      <Metric label="Releases" value={v(s?.releases)} sub={s ? `${s.releasesThisWeek} this week` : ' '} />
      <Metric label="Builders" value={v(s?.builders)} sub="shipping in public" />
      <Metric label="GNOT tipped" value={s ? gnot(s.tips) : '—'} sub="sent straight to builders" accent />
    </div>
  )
}

export function PanelHead({ icon, title, sub, right }: { icon: ReactNode; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/20 [&_svg]:size-4">{icon}</span>
        <div>
          <div className="display-sm text-[15px] leading-tight">{title}</div>
          {sub && <div className="mt-0.5 text-[12.5px] leading-snug text-ink-400">{sub}</div>}
        </div>
      </div>
      {right}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange(v: T): void; options: { id: T; label: ReactNode }[] }) {
  return (
    <div className="flex shrink-0 rounded-[12px] border border-white/[0.07] bg-ink-950/70 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-[13px] font-semibold transition [&_svg]:size-4 ${
            value === o.id ? 'bg-white/[0.09] text-ink-100 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/10' : 'text-ink-400 hover:text-ink-100'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// Chip: a pill toggle for filters.
export function Chip({ on, onClick, children }: { on: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12.5px] font-semibold transition ${
        on ? 'border-brand-400/40 bg-brand-400/[0.08] text-brand-200' : 'border-white/[0.08] bg-ink-950/50 text-ink-300 hover:border-white/20 hover:text-ink-100'
      }`}
    >
      {children}
    </button>
  )
}

// StatStrip: the headline numbers in one dense row, for phones.
export function StatStrip({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-[14px] border border-white/[0.08] bg-white/[0.06]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([l, v]) => (
        <div key={l} className="min-w-0 bg-ink-950/90 px-3 py-2.5">
          <div className="display-sm truncate text-[18px] leading-none tabular-nums">{v}</div>
          <div className="mt-1.5 truncate font-mono text-[9px] tracking-[0.1em] text-ink-400 uppercase">{l}</div>
        </div>
      ))}
    </div>
  )
}

// MobileHead: a page title for phones: short, with an optional stat strip.
export function MobileHead({ eyebrow, title, accent, sub, children }: { eyebrow: string; title: string; accent?: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <section className="animate-fade-up px-1 pt-1">
      <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.2em] text-ink-300 uppercase">
        <LiveDot /> {eyebrow}
      </div>
      <h1 className="display mt-3 text-[32px] leading-[1]">
        {title} {accent && <span className="hl">{accent}</span>}
      </h1>
      {sub && <p className="mt-2.5 text-[14px] leading-relaxed text-ink-300">{sub}</p>}
      {children && <div className="mt-4">{children}</div>}
    </section>
  )
}
