import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, List, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { LiveDot, Segments, Tape } from '../components/Decor'
import { PixelCover, PixelAvatar } from '../components/Pixel'
import { ProjectCard, ProjectSkeleton } from '../components/ProjectCard'
import { Empty, ErrorBox } from '../components/ui'
import { useApi, usePaged } from '../lib/app'
import { CATEGORY_LABEL, ago, gnot, short } from '../lib/format'
import { go, href } from '../lib/router'
import type { Page as PageOf, Project, Release } from '../lib/types'

const SORTS = [
  { id: 'trending', label: 'Trending' },
  { id: 'updated', label: 'Recently shipped' },
  { id: 'new', label: 'Newest' },
  { id: 'streak', label: 'Streak' },
  { id: 'supported', label: 'Most tipped' },
  { id: 'releases', label: 'Most releases' },
]

const PAGE = 24

function Featured({ items }: { items: Project[] }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || items.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000)
    return () => clearInterval(t)
  }, [items.length, paused])
  const p = items[i]
  if (!p) return <div className="stage h-[300px] animate-pulse" />
  const shippedRecently = p.lastShipped && Date.now() / 1000 - p.lastShipped < 7 * 86400
  return (
    <section className="stage dots relative grid min-h-[300px] items-center gap-8 p-6 sm:p-10 md:grid-cols-[1.3fr_1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-[radial-gradient(closest-side,rgb(255_210_7/0.08),transparent)]" />
      <div key={p.slug} className="animate-fade-up relative">
        <span className="pill bg-brand-400 text-ink-950">{shippedRecently ? 'Shipping now' : 'Featured'}</span>
        <h1 className="display mt-4 text-[clamp(2.2rem,5vw,3.6rem)]">{p.name}</h1>
        <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-ink-300">{p.tagline}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-ink-200">{p.realmPath ? 'Realm' : short(p.owner)}</span>
          <span className="flex items-center gap-2 text-ink-300">
            <LiveDot /> {p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Nothing shipped yet'}
          </span>
          <span className="text-ink-400">{p.streak}w streak</span>
          {p.tips > 0 && <span className="font-semibold text-emerald-300">{gnot(p.tips)} GNOT tipped</span>}
        </div>
        <a href={href.project(p.slug)} className="btn-primary mt-7 h-12 px-5">
          Open project <ArrowRight className="size-4" />
        </a>
        <div className="mt-8 flex gap-1.5">
          {items.map((x, j) => (
            <button key={x.slug} onClick={() => setI(j)} className={`h-1.5 rounded-full transition-all ${j === i ? 'w-8 bg-brand-400' : 'w-5 bg-white/15 hover:bg-white/30'}`} aria-label={`Show ${x.name}`} />
          ))}
        </div>
      </div>
      <div className="relative hidden md:block">
        <a href={href.project(p.slug)} key={p.slug} className="animate-fade-up block rotate-[3deg] rounded-[22px] border border-brand-400/25 p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] transition hover:rotate-0">
          <PixelCover seed={p.slug} px={190} className="aspect-square rounded-[16px]" />
        </a>
        <div className="absolute right-2 -bottom-2 flex gap-2">
          <button className="btn-ghost size-10 p-0" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} aria-label="Previous">
            <ChevronLeft className="size-4" />
          </button>
          <button className="btn-ghost size-10 p-0" onClick={() => setI((x) => (x + 1) % items.length)} aria-label="Next">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  )
}

function Row({ p }: { p: Project }) {
  return (
    <a href={href.project(p.slug)} className="flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.03]">
      <PixelAvatar seed={p.slug} size={44} />
      <div className="min-w-0 flex-1">
        <div className="display-sm truncate text-[15px]">{p.name}</div>
        <div className="truncate text-xs text-ink-400">{p.tagline}</div>
      </div>
      <span className="hidden w-24 font-mono text-[10px] tracking-[0.12em] text-ink-400 uppercase sm:block">{CATEGORY_LABEL[p.category]}</span>
      <div className="hidden w-40 md:block">
        <Segments value={Math.min(p.streak, 12)} />
      </div>
      <span className="w-16 text-right font-mono text-xs text-ink-300">{p.releases} rel</span>
      <span className="w-20 text-right font-mono text-xs text-emerald-300">{p.tips ? `${gnot(p.tips)} G` : '—'}</span>
    </a>
  )
}

export function Explore({ category, initialQuery }: { category?: string; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery ?? '')
  const [debounced, setDebounced] = useState(initialQuery ?? '')
  const [sort, setSort] = useState('trending')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])

  const featured = useApi<PageOf<Project>>('projects', { sort: 'trending', limit: 4 })
  const all = useApi<PageOf<Project>>('projects', { sort: 'new', limit: 50 })
  const feed = useApi<PageOf<Release>>('feed', { limit: 10 })
  const res = usePaged<Project>('projects', { category, q: debounced, sort }, PAGE)
  const ready = res.total !== undefined
  const total = res.total ?? 0

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of all.data?.items ?? []) c[p.category] = (c[p.category] ?? 0) + 1
    return c
  }, [all.data])
  const tape = (feed.data?.items ?? []).map((r) => (
    <span key={`${r.slug}/${r.n}`}>
      <b className="font-bold">{r.projectName}</b> shipped <b className="font-mono font-bold">{r.version}</b>
      {r.tips > 0 && (
        <>
          {' '}
          · <b className="font-bold">{gnot(r.tips)} GNOT</b> tipped
        </>
      )}
    </span>
  ))

  return (
    <div className="space-y-6">
      {!category && !initialQuery && <Featured items={featured.data?.items ?? []} />}
      {!category && !initialQuery && <Tape items={tape} />}

      <div className="flex flex-col gap-3 pt-2">
        <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-[14px] border border-white/[0.07] bg-ink-900 p-1">
          {[['', 'All'], ...Object.entries(CATEGORY_LABEL)].map(([id, label]) => {
            const on = (category ?? '') === id
            const n = id ? counts[id] ?? 0 : all.data?.items.length ?? 0
            return (
              <button
                key={id}
                onClick={() => go(href.explore(id || undefined))}
                className={`flex shrink-0 items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-semibold transition ${on ? 'bg-ink-800 text-ink-100 ring-1 ring-white/10' : 'text-ink-300 hover:text-ink-100'}`}
              >
                {label}
                <span className={`rounded-[5px] px-1.5 font-mono text-[10.5px] ${on ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.06] text-ink-400'}`}>{n}</span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <input className="input h-11 pl-10" placeholder="Filter by name or tagline" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input h-11 w-auto pr-8" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="flex rounded-[12px] border border-white/[0.07] bg-ink-900 p-1">
            {(['grid', 'list'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`grid size-9 place-items-center rounded-[9px] ${view === v ? 'bg-ink-800 text-ink-100 ring-1 ring-white/10' : 'text-ink-400'}`} aria-label={`${v} view`}>
                {v === 'grid' ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="font-mono text-[11px] tracking-[0.14em] text-ink-400 uppercase">
        {ready && `${total} project${total === 1 ? '' : 's'}`}
        {debounced && ` matching “${debounced}”`}
      </div>
      {res.error && <ErrorBox message={res.error} />}

      {view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {res.items.map((p) => (
            <ProjectCard key={p.slug} p={p} />
          ))}
          {!ready && res.loading && Array.from({ length: 6 }, (_, i) => <ProjectSkeleton key={i} />)}
        </div>
      ) : (
        <div className="card divide-y divide-white/[0.05] overflow-hidden">
          {res.items.map((p) => (
            <Row key={p.slug} p={p} />
          ))}
        </div>
      )}
      {ready && res.items.length === 0 && (
        <Empty
          title="No projects found"
          body={debounced ? `Nothing matches “${debounced}”.` : 'No one has registered a project here yet.'}
          action={
            <a href={href.new()} className="btn-primary">
              Launch yours
            </a>
          }
        />
      )}
      {ready && !res.done && (
        <div className="text-center">
          <button className="btn-ghost" onClick={res.more} disabled={res.loading}>
            Load more
          </button>
        </div>
      )}
    </div>
  )
}
