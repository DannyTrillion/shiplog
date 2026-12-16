import { ArrowRight, ChevronLeft, ChevronRight, Compass, LayoutGrid, List, Search, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Glow, MobileHead, NetworkMetrics, PageHead, Segmented, StatStrip, useStats } from '../components/Dash'
import { useMobile } from '../lib/media'
import { compact } from '../lib/format'
import { LiveDot, Segments, Ticker } from '../components/Decor'
import { PixelCover, PixelAvatar } from '../components/Pixel'
import { ProjectCard, ProjectRow, ProjectSkeleton } from '../components/ProjectCard'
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
  if (!p) return <div className="h-[340px] animate-pulse" />
  const shippedRecently = p.lastShipped && Date.now() / 1000 - p.lastShipped < 7 * 86400
  return (
    <div className="relative grid min-h-[340px] items-center gap-10 p-6 sm:p-10 md:grid-cols-[1.25fr_1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div key={p.slug} className="animate-fade-up relative">
        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-ink-300 uppercase">
          <span className="flex items-center gap-2 rounded-[8px] bg-brand-400 px-2 py-1 text-ink-950">
            {shippedRecently ? 'Shipping now' : 'Featured'}
          </span>
          <span>
            {String(i + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
        </div>
        <h1 className="display mt-5 text-[clamp(2.4rem,5.4vw,4rem)]">{p.name}</h1>
        <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-ink-200">{p.tagline}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.07] bg-ink-950/60 px-3 py-1.5 text-[12.5px] text-ink-200">
            {p.realmPath ? <ShieldCheck className="size-3.5 text-sky-300" /> : <PixelAvatar seed={p.owner} size={16} rounded="rounded-[4px]" />}
            {p.realmPath ? 'Realm' : short(p.owner)}
          </span>
          <span className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.07] bg-ink-950/60 px-3 py-1.5 font-mono text-[12px] text-ink-200">
            <LiveDot /> {p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Nothing shipped yet'}
          </span>
          <span className="inline-flex items-center rounded-[10px] border border-white/[0.07] bg-ink-950/60 px-3 py-1.5 font-mono text-[12px] text-ink-200">{p.streak}w streak</span>
          {p.tips > 0 && (
            <span className="inline-flex items-center rounded-[10px] border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1.5 font-mono text-[12px] text-emerald-300">
              {gnot(p.tips)} GNOT tipped
            </span>
          )}
        </div>
        <div className="mt-8 flex items-center gap-5">
          <a href={href.project(p.slug)} className="btn-primary h-12 px-5">
            Open project <ArrowRight className="size-4" />
          </a>
          <div className="flex items-center gap-1.5">
            <button className="grid size-8 place-items-center rounded-[9px] text-ink-400 ring-1 ring-white/10 transition hover:text-ink-100" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} aria-label="Previous project">
              <ChevronLeft className="size-4" />
            </button>
            {items.map((x, j) => (
              <button key={x.slug} onClick={() => setI(j)} className={`h-1.5 rounded-full transition-all ${j === i ? 'w-8 bg-brand-400' : 'w-4 bg-white/15 hover:bg-white/30'}`} aria-label={`Show ${x.name}`} />
            ))}
            <button className="grid size-8 place-items-center rounded-[9px] text-ink-400 ring-1 ring-white/10 transition hover:text-ink-100" onClick={() => setI((x) => (x + 1) % items.length)} aria-label="Next project">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="relative hidden md:block">
        <div className="pointer-events-none absolute inset-10 rounded-full bg-brand-400/[0.07] blur-3xl" />
        <a
          href={href.project(p.slug)}
          key={p.slug}
          className="animate-fade-up relative block rotate-[2.5deg] rounded-[22px] border border-brand-400/25 bg-ink-950/80 p-2.5 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgb(27_225_255/0.05)] transition duration-500 hover:rotate-0"
        >
          <PixelCover seed={p.slug} px={190} className="aspect-[5/4] rounded-[15px]" />
          <div className="flex items-center justify-between px-2 pt-3 pb-1">
            <span className="font-mono text-[10.5px] tracking-[0.18em] text-ink-400 uppercase">{CATEGORY_LABEL[p.category] ?? p.category}</span>
            <span className="font-mono text-[10.5px] text-ink-300">{p.releases} releases</span>
          </div>
        </a>
      </div>
    </div>
  )
}

const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 sm:grid-cols-[minmax(0,1fr)_96px_150px_70px_80px]'

function Row({ p }: { p: Project }) {
  return (
    <a href={href.project(p.slug)} className={`${ROW} py-3.5 transition hover:bg-white/[0.03]`}>
      <div className="flex min-w-0 items-center gap-3.5">
        <PixelAvatar seed={p.slug} size={44} />
        <div className="min-w-0">
          <div className="display-sm truncate text-[15px]">{p.name}</div>
          <div className="truncate text-[12.5px] text-ink-400">{p.tagline}</div>
        </div>
      </div>
      <span className="hidden font-mono text-[10px] tracking-[0.12em] text-ink-400 uppercase sm:block">{CATEGORY_LABEL[p.category]}</span>
      <div className="hidden sm:block">
        <Segments value={Math.min(p.streak, 12)} />
      </div>
      <span className="hidden text-right font-mono text-xs text-ink-300 sm:block">{p.releases}</span>
      <span className="text-right font-mono text-xs text-emerald-300">{p.tips ? `${gnot(p.tips)} G` : '—'}</span>
    </a>
  )
}

function MobileStats() {
  const s = useStats()
  const v = (n?: number) => (n === undefined ? '—' : compact(n))
  return (
    <StatStrip
      items={[
        ['Projects', v(s?.projects)],
        ['Releases', v(s?.releases)],
        ['Builders', v(s?.builders)],
        ['Tipped', s ? gnot(s.tips) : '—'],
      ]}
    />
  )
}

export function Explore({ category, initialQuery }: { category?: string; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery ?? '')
  const [debounced, setDebounced] = useState(initialQuery ?? '')
  const [sort, setSort] = useState('trending')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const mobile = useMobile()
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])

  const top = !category && !initialQuery
  const featured = useApi<PageOf<Project>>(top ? 'projects' : null, { sort: 'trending', limit: 4 })
  const all = useApi<PageOf<Project>>('projects', { sort: 'new', limit: 50 })
  const feed = useApi<PageOf<Release>>(top ? 'feed' : null, { limit: 10 })
  const res = usePaged<Project>('projects', { category, q: debounced, sort }, PAGE)
  const ready = res.total !== undefined
  const total = res.total ?? 0

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of all.data?.items ?? []) c[p.category] = (c[p.category] ?? 0) + 1
    return c
  }, [all.data])
  const heading = category ? CATEGORY_LABEL[category] ?? category : debounced ? 'Search results' : 'All projects'

  return (
    <div className="space-y-6 max-md:space-y-4">
      {top && mobile ? (
        <MobileHead eyebrow="Explore · on-chain" title="Every project," accent="one place." >
          <MobileStats />
        </MobileHead>
      ) : top ? (
        <section className="stage animate-fade-up">
          <Glow />
          <Featured items={featured.data?.items ?? []} />
          <div className="relative border-t border-white/[0.06] p-3 sm:p-4">
            <NetworkMetrics />
          </div>
        </section>
      ) : (
        <PageHead
          icon={<Compass />}
          eyebrow="Explore"
          title={category ? CATEGORY_LABEL[category] ?? category : 'Search'}
          accent={category ? 'projects' : undefined}
          sub={category ? `Every ${CATEGORY_LABEL[category] ?? category} project shipping on Shiplog, with its streak, releases and tips.` : 'Projects whose name or tagline matches your search.'}
        />
      )}
      {top && !mobile && <Ticker releases={feed.data?.items ?? []} />}

      <section className="stage p-2.5">
        <div className="scrollbar-none flex gap-1 overflow-x-auto">
          {[['', 'All'], ...Object.entries(CATEGORY_LABEL)].map(([id, label]) => {
            const on = (category ?? '') === id
            const n = id ? counts[id] ?? 0 : all.data?.items.length ?? 0
            return (
              <button
                key={id}
                onClick={() => go(href.explore(id || undefined))}
                className={`flex shrink-0 items-center gap-2 rounded-[11px] px-3.5 py-2 text-[13px] font-semibold transition ${
                  on ? 'bg-brand-400/10 text-brand-200 ring-1 ring-brand-400/35' : 'text-ink-300 hover:bg-white/[0.04] hover:text-ink-100'
                }`}
              >
                {label}
                <span className={`rounded-[6px] px-1.5 font-mono text-[10.5px] ${on ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.06] text-ink-400'}`}>{n}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-2.5 flex gap-2 border-t border-white/[0.06] pt-2.5">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <input className="input h-11 bg-ink-950/70 pl-10" placeholder="Filter by name or tagline" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input h-11 w-auto bg-ink-950/70 pr-8 max-md:max-w-[128px] max-md:text-[13px]" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          {!mobile && <Segmented<"grid" | "list">
            value={view}
            onChange={setView}
            options={[
              { id: 'grid', label: <LayoutGrid aria-label="Grid view" /> },
              { id: 'list', label: <List aria-label="List view" /> },
            ]}
          />}
        </div>
      </section>

      <div className="flex items-end justify-between gap-4 px-1 pt-2 max-md:pt-0">
        <div>
          <div className="eyebrow max-md:hidden">Directory</div>
          <h2 className="display-sm mt-2.5 text-[22px]">
            {heading} {ready && <span className="text-ink-400">· {total}</span>}
          </h2>
        </div>
        <span className="pb-1 font-mono text-[11px] tracking-[0.12em] text-ink-400 uppercase max-md:hidden">
          {debounced ? `Matching “${debounced}”` : `Sorted by ${SORTS.find((s) => s.id === sort)?.label.toLowerCase()}`}
        </span>
      </div>
      {res.error && <ErrorBox message={res.error} />}

      {mobile ? (
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[18px] border border-white/[0.08] bg-ink-950/80">
          {res.items.map((p) => (
            <ProjectRow key={p.slug} p={p} />
          ))}
          {!ready && res.loading && Array.from({ length: 5 }, (_, i) => <div key={i} className="h-[76px] animate-pulse bg-white/[0.02]" />)}
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {res.items.map((p) => (
            <ProjectCard key={p.slug} p={p} />
          ))}
          {!ready && res.loading && Array.from({ length: 6 }, (_, i) => <ProjectSkeleton key={i} />)}
        </div>
      ) : (
        res.items.length > 0 && (
          <div className="stage">
            <div className={`${ROW} border-b border-white/[0.06] py-3 font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase`}>
              <span>Project</span>
              <span className="hidden sm:block">Category</span>
              <span className="hidden sm:block">Streak</span>
              <span className="hidden text-right sm:block">Releases</span>
              <span className="text-right">Tipped</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {res.items.map((p) => (
                <Row key={p.slug} p={p} />
              ))}
            </div>
          </div>
        )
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
