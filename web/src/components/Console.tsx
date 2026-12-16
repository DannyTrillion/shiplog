import type { ReactNode } from 'react'
import { LiveDot } from './Decor'

// ConsoleBar: the strip across the top of every landing stage. A path on the
// left, live status chips on the right.
export function ConsoleBar({ path, right }: { path: string; right?: ReactNode }) {
  const [scheme, ...rest] = path.split('://')
  const parts = rest.join('://').split('/')
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.07] px-5 py-3.5">
      <div className="flex gap-1.5" aria-hidden>
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-brand-400" />
      </div>
      <span className="font-mono text-[12px] text-ink-300">
        {scheme}
        <span className="text-ink-400">://</span>
        {parts.map((p, i) => (
          <span key={i}>
            {i > 0 && <span className="text-ink-400">/</span>}
            <span className={i === parts.length - 1 && parts.length > 1 ? 'text-brand-300' : ''}>{p}</span>
          </span>
        ))}
      </span>
      {right && <div className="ml-auto flex flex-wrap items-center gap-2 font-mono text-[11.5px]">{right}</div>}
    </div>
  )
}

export function StatusChip({ children, live, className = '' }: { children: ReactNode; live?: boolean; className?: string }) {
  return (
    <span className={`flex items-center gap-2 rounded-[8px] border border-white/[0.08] bg-ink-950/70 px-2.5 py-1 text-ink-300 tabular-nums ${className}`}>
      {live && <LiveDot />}
      {children}
    </span>
  )
}

// StageGlow: the hairline across the top edge of a stage.
export function StageGlow() {
  return <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/50 to-transparent" />
}

// Readout: a small labelled mono value.
export function Readout({ k, v, accent, className = '' }: { k: ReactNode; v: ReactNode; accent?: boolean; className?: string }) {
  return (
    <div className={`min-w-0 rounded-[12px] border border-white/[0.06] bg-ink-950/60 px-3.5 py-2.5 ${className}`}>
      <div className="truncate font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{k}</div>
      <div className={`mt-0.5 truncate font-mono text-[12.5px] tabular-nums ${accent ? 'text-brand-300' : 'text-ink-100'}`}>{v}</div>
    </div>
  )
}

// PaneHead: icon, title and one line, for a well inside a stage.
export function PaneHead({ icon, title, sub, right }: { icon: ReactNode; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/20 [&_svg]:size-[18px]">{icon}</span>
        <div>
          <div className="display-sm text-[16px] leading-tight">{title}</div>
          {sub && <div className="mt-1 text-[13px] leading-snug text-ink-400">{sub}</div>}
        </div>
      </div>
      {right}
    </div>
  )
}
