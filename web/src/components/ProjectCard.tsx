import { ChevronRight, Coins, ShieldCheck, Users } from 'lucide-react'
import { CATEGORY_LABEL, KIND_STYLE, ago, compact, gnot, short } from '../lib/format'
import { href } from '../lib/router'
import type { Project } from '../lib/types'
import { Segments } from './Decor'
import { PixelAvatar, PixelCover } from './Pixel'

function status(p: Project): { label: string; live: boolean } {
  if (!p.lastShipped) return { label: 'Upcoming', live: false }
  const days = (Date.now() / 1000 - p.lastShipped) / 86400
  if (days < 7) return { label: `Shipped ${ago(p.lastShipped)}`, live: true }
  return { label: `Last ship ${ago(p.lastShipped)}`, live: false }
}

export function ProjectCard({ p, rank }: { p: Project; rank?: number }) {
  const st = status(p)
  const kind = p.latest ? KIND_STYLE[p.latest.kind] : undefined
  return (
    <a href={href.project(p.slug)} className="card card-hover group animate-fade-up flex flex-col overflow-hidden rounded-[18px] bg-ink-850/80 p-2 backdrop-blur hover:shadow-[0_24px_50px_-30px_rgb(0_0_0/0.9)]">
      <PixelCover seed={p.slug} className="aspect-[4/3] rounded-[13px]">
        <span className={`pill absolute top-2.5 left-2.5 bg-ink-950/80 backdrop-blur ${st.live ? 'text-ink-100' : 'text-ink-300'}`}>
          <span className={`size-1.5 rounded-[1px] ${st.live ? 'bg-brand-400' : 'bg-ink-400'}`} />
          {st.label}
        </span>
        {rank !== undefined && <span className="pill absolute top-2.5 right-2.5 bg-brand-400 font-mono text-ink-950">#{rank}</span>}
        {p.realmPath && (
          <span className="pill absolute right-2.5 bottom-2.5 bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30 backdrop-blur">
            <ShieldCheck className="size-3" /> Realm
          </span>
        )}
        <span className="absolute bottom-2.5 left-2.5 font-mono text-[10px] tracking-[0.14em] text-ink-200/80 uppercase">{CATEGORY_LABEL[p.category] ?? p.category}</span>
      </PixelCover>
      <div className="px-2 pt-3 pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="display-sm truncate text-[17px] text-ink-100 group-hover:text-brand-300">{p.name}</h3>
          {p.tips > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-300">
              <Coins className="size-3.5" /> {gnot(p.tips)}
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-[13px] text-ink-400">{p.realmPath ? p.realmPath.replace(/^gno\.land/, '') : short(p.owner)}</div>
        <p className="mt-2 line-clamp-2 min-h-[2.6em] text-[13.5px] leading-snug text-ink-300">{p.tagline || 'No tagline yet.'}</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1">
            <Segments value={Math.min(p.streak, 12)} />
          </div>
          <span className="font-mono text-[11px] text-ink-300">
            <span className="font-semibold text-ink-100">{p.streak}w</span> streak
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-2.5 text-[12px] text-ink-400">
          {p.latest ? (
            <>
              <span className="font-mono text-ink-200">{p.latest.version}</span>
              {kind && <span className="truncate">{kind.emoji} {kind.label}</span>}
            </>
          ) : (
            <span>Nothing shipped yet</span>
          )}
          <span className="ml-auto inline-flex items-center gap-1">
            <Users className="size-3.5" /> {compact(p.followers)}
          </span>
          <span>🚀 {compact(p.reactions)}</span>
        </div>
      </div>
    </a>
  )
}

export function ProjectSkeleton() {
  return (
    <div className="card rounded-[18px] p-2">
      <div className="aspect-[4/3] animate-pulse rounded-[12px] bg-white/[0.04]" />
      <div className="space-y-2 px-2 pt-3 pb-2">
        <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-8 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-2.5 animate-pulse rounded bg-white/[0.04]" />
      </div>
    </div>
  )
}

// ProjectRow: one dense, tappable line per project, for phones.
export function ProjectRow({ p }: { p: Project }) {
  return (
    <a href={href.project(p.slug)} className="flex items-center gap-3 px-3.5 py-3 active:bg-white/[0.04]">
      <PixelAvatar seed={p.slug} size={48} rounded="rounded-[13px]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="display-sm truncate text-[15px]">{p.name}</span>
          {p.realmPath && <ShieldCheck className="size-3.5 shrink-0 text-sky-300" aria-label="Realm" />}
        </div>
        <div className="truncate text-[13px] text-ink-300">{p.tagline || 'No tagline yet.'}</div>
        <div className="mt-1 flex items-center gap-2 font-mono text-[10.5px] text-ink-400">
          <span className="text-brand-300">{p.latest?.version ?? 'new'}</span>
          <span>· {p.streak}w streak</span>
          <span>· {p.releases} rel.</span>
        </div>
      </div>
      {p.tips > 0 ? <span className="shrink-0 font-mono text-[11.5px] text-emerald-300">{gnot(p.tips)} G</span> : <ChevronRight className="size-4 shrink-0 text-ink-400" />}
    </a>
  )
}
