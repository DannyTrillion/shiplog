import { Coins, ExternalLink, GitCommitHorizontal, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../lib/app'
import { REACTIONS, ago, gnot, short } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { href } from '../lib/router'
import type { ReactionKind, Release } from '../lib/types'
import { TipModal } from './Tip'
import { Avatar, KindBadge } from './ui'

// ReactionBar toggles reactions optimistically; the chain confirms them.
export function ReactionBar({ r, owner }: { r: Release; owner?: string }) {
  const { tx, address } = useApp()
  const [counts, setCounts] = useState(r.reactions)
  const [mine, setMine] = useState<ReactionKind[]>(r.mine)
  const [popped, setPopped] = useState<string | null>(null)
  const [tipping, setTipping] = useState(false)
  useEffect(() => {
    setCounts(r.reactions)
    setMine(r.mine)
  }, [r])

  const toggle = async (k: ReactionKind) => {
    const had = mine.includes(k)
    setMine((m) => (had ? m.filter((x) => x !== k) : [...m, k]))
    setCounts((c) => ({ ...c, [k]: Math.max(0, c[k] + (had ? -1 : 1)) }))
    setPopped(k)
    setTimeout(() => setPopped(null), 400)
    const ok = await tx(had ? 'Reaction removed' : 'Reaction sent', 'React', [r.slug, r.n, k])
    if (!ok) {
      setMine(r.mine)
      setCounts(r.reactions)
    }
  }

  // Realm-owned projects can't receive tips (the realm couldn't spend them).
  const canTip = !r.realmPath && (!owner || !address || owner !== address)

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {REACTIONS.map((x) => {
        const on = mine.includes(x.id)
        const n = counts[x.id] ?? 0
        return (
          <button
            key={x.id}
            onClick={() => toggle(x.id)}
            title={x.label}
            className={`group inline-flex h-8 items-center gap-1.5 rounded-[12px] border px-2.5 text-sm transition ${
              on
                ? 'border-brand-400/50 bg-brand-400/12 text-brand-200 shadow-[inset_0_0_0_1px_rgb(27_225_255/0.15)]'
                : 'border-white/[0.08] bg-ink-950/60 text-ink-300 hover:border-white/20'
            }`}
          >
            <span className={`text-[15px] leading-none transition group-hover:scale-110 ${popped === x.id ? 'animate-pop' : ''}`}>{x.emoji}</span>
            {n > 0 && <span className="text-xs font-semibold tabular-nums">{n}</span>}
          </button>
        )
      })}
      {canTip && (
        <button
          onClick={() => setTipping(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-emerald-400/25 bg-emerald-400/[0.07] px-3 text-xs font-semibold text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-400/10"
        >
          <Coins className="size-3.5" />
          {r.tips > 0 ? `${gnot(r.tips)} GNOT` : 'Tip'}
        </button>
      )}
      {!canTip && r.tips > 0 && (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-emerald-300">
          <Coins className="size-3.5" /> {gnot(r.tips)} GNOT tipped
        </span>
      )}
      <TipModal open={tipping} onClose={() => setTipping(false)} slug={r.slug} n={r.n} name={r.projectName} version={r.version} />
    </div>
  )
}

export function ReleaseCard({ r, showProject, owner, full }: { r: Release; showProject?: boolean; owner?: string; full?: boolean }) {
  const [expanded, setExpanded] = useState(!!full)
  const long = r.notes.length > 280 || r.notes.split('\n').length > 6
  return (
    <article className="card card-hover animate-fade-up overflow-hidden rounded-[18px] bg-ink-850/85 backdrop-blur hover:shadow-[0_24px_50px_-30px_rgb(0_0_0/0.9)]">
      <div className="p-5 max-sm:p-4">
        <div className="flex items-start gap-3">
          {showProject && <Avatar seed={r.slug} label={r.projectName} size={44} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              {showProject && (
                <a href={href.project(r.slug)} className="font-semibold text-ink-100 hover:text-brand-300">
                  {r.projectName}
                </a>
              )}
              <span className="rounded-[8px] bg-ink-950 px-1.5 py-0.5 font-mono text-xs text-ink-200 ring-1 ring-white/10">{r.version}</span>
              <KindBadge kind={r.kind} />
              {r.realmPath && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-300" title={`Posted by the realm ${r.realmPath}`}>
                  <ShieldCheck className="size-3.5" /> Realm-verified
                </span>
              )}
              <span className="text-xs text-ink-400">· {ago(r.at)}</span>
            </div>
            <a href={href.release(r.slug, r.n)} className={`display-sm mt-1.5 block text-[19px] leading-snug text-ink-100 hover:text-brand-300 ${showProject ? 'max-sm:hidden' : ''}`}>
              {r.title}
            </a>
          </div>
        </div>
        {showProject && (
          <a href={href.release(r.slug, r.n)} className="display-sm mt-3 block text-[18px] leading-snug text-ink-100 sm:hidden">
            {r.title}
          </a>
        )}
        {r.notes && (
          <div className={`relative mt-3 ${showProject ? 'sm:pl-[56px]' : ''}`}>
            <div className={!expanded && long ? 'max-h-36 overflow-hidden' : ''}>
              <Markdown source={r.notes} />
            </div>
            {!expanded && long && (
              <>
                <div className="pointer-events-none absolute inset-x-0 bottom-6 h-14 bg-gradient-to-t from-ink-850 to-transparent" />
                <button onClick={() => setExpanded(true)} className="mt-1 text-xs font-semibold text-brand-300 hover:text-brand-200">
                  Read more
                </button>
              </>
            )}
          </div>
        )}
        <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 ${showProject ? 'sm:pl-[56px]' : ''}`}>
          <ReactionBar r={r} owner={owner} />
          <div className="flex items-center gap-3 text-xs text-ink-400">
            {r.link && (
              <a href={r.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink-100">
                <GitCommitHorizontal className="size-3.5" /> Source <ExternalLink className="size-3" />
              </a>
            )}
            <a href={href.builder(r.author)} className="font-mono hover:text-ink-100" title={r.author}>
              by {short(r.author)}
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}

export function ReleaseSkeleton() {
  return (
    <div className="card rounded-[18px] p-5">
      <div className="flex gap-3">
        <div className="size-10 animate-pulse rounded-[12px] bg-white/[0.05]" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.05]" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-full animate-pulse rounded bg-white/[0.04]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-white/[0.04]" />
        </div>
      </div>
    </div>
  )
}
