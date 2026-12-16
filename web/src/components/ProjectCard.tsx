import { Coins, Flame, ShieldCheck, Users } from 'lucide-react'
import { ago, compact, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Project } from '../lib/types'
import { Avatar, CategoryBadge, KindBadge } from './ui'

export function ProjectCard({ p, rank }: { p: Project; rank?: number }) {
  return (
    <a href={href.project(p.slug)} className="card card-hover group animate-fade-up flex flex-col p-5">
      <div className="flex items-start gap-3">
        <Avatar seed={p.slug} label={p.name} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-ink-100 group-hover:text-brand-200">{p.name}</h3>
            {p.realmPath && <ShieldCheck className="size-4 shrink-0 text-sky-300" aria-label="Realm-owned" />}
            {rank !== undefined && <span className="ml-auto font-mono text-xs text-ink-400">#{rank}</span>}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <CategoryBadge category={p.category} />
            {p.streak > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-orange-300">
                <Flame className="size-3.5" /> {p.streak}w
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-ink-300">{p.tagline || 'No tagline yet.'}</p>
      {p.latest ? (
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-ink-200">{p.latest.version}</span>
            <KindBadge kind={p.latest.kind} />
            <span className="ml-auto text-ink-400">{ago(p.latest.at)}</span>
          </div>
          <div className="mt-1 truncate text-sm font-medium text-ink-100">{p.latest.title}</div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-ink-400">Nothing shipped yet</div>
      )}
      <div className="mt-4 flex items-center gap-4 text-xs text-ink-400">
        <span>
          <span className="font-semibold text-ink-200">{p.releases}</span> releases
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" /> {compact(p.followers)}
        </span>
        <span>🚀 {compact(p.reactions)}</span>
        {p.tips > 0 && (
          <span className="ml-auto inline-flex items-center gap-1 font-semibold text-emerald-300">
            <Coins className="size-3.5" /> {gnot(p.tips)}
          </span>
        )}
      </div>
    </a>
  )
}

export function ProjectSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex gap-3">
        <div className="size-11 animate-pulse rounded-xl bg-white/[0.05]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-1/4 animate-pulse rounded bg-white/[0.04]" />
        </div>
      </div>
      <div className="mt-4 h-10 animate-pulse rounded bg-white/[0.04]" />
      <div className="mt-4 h-14 animate-pulse rounded-xl bg-white/[0.04]" />
    </div>
  )
}
