import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { CATEGORY_LABEL, KIND_STYLE, hue } from '../lib/format'

export function Avatar({ seed, label, size = 40, rounded = 'rounded-xl' }: { seed: string; label: string; size?: number; rounded?: string }) {
  const h = hue(seed)
  const initials = label
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?'
  return (
    <div
      className={`grid shrink-0 place-items-center font-bold text-white/95 shadow-inner ${rounded}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(135deg, hsl(${h} 70% 52%), hsl(${(h + 40) % 360} 75% 38%))`,
        boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.25), 0 4px 14px -6px rgb(0 0 0 / 0.6)',
      }}
      aria-hidden
    >
      {initials}
    </div>
  )
}

export function KindBadge({ kind }: { kind: string }) {
  const s = KIND_STYLE[kind] ?? { label: kind, emoji: '•', cls: 'text-ink-300 bg-white/5 ring-white/10' }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}>
      <span aria-hidden>{s.emoji}</span>
      {s.label}
    </span>
  )
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <a
      href={`#/explore/${category}`}
      className="inline-flex items-center rounded-full bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-ink-300 ring-1 ring-inset ring-white/10 transition hover:text-ink-100 hover:ring-white/20"
    >
      {CATEGORY_LABEL[category] ?? category}
    </a>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-white/[0.05] ${className}`} />
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-white/[0.04] text-ink-300">{icon}</div>}
      <div className="font-semibold text-ink-100">{title}</div>
      {body && <div className="mt-1 max-w-md text-sm text-ink-400">{body}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] px-5 py-4 text-sm text-rose-200">
      {message}
    </div>
  )
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function SectionTitle({ icon, title, action, sub }: { icon?: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink-100">
          {icon && <span className="text-brand-400">{icon}</span>}
          {title}
        </h2>
        {sub && <p className="mt-0.5 text-sm text-ink-400">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose(): void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal aria-label={title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`animate-fade-up relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-900 shadow-2xl sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.06] bg-ink-900/95 px-6 py-4 backdrop-blur">
          <h3 className="font-semibold text-ink-100">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-400 transition hover:bg-white/5 hover:text-ink-100" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-400">{hint}</span>}
    </label>
  )
}

export function StatTile({ value, label, icon, accent }: { value: ReactNode; label: string; icon?: ReactNode; accent?: boolean }) {
  return (
    <div className={`card px-4 py-3.5 ${accent ? 'border-brand-400/20 bg-brand-400/[0.04]' : ''}`}>
      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-400">
        {icon}
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold tabular-nums tracking-tight ${accent ? 'text-gradient' : 'text-ink-100'}`}>{value}</div>
    </div>
  )
}
