import { Activity, ArrowRight, CalendarDays, Flame, PieChart, Radio, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Chip, Metric, MobileHead, PageHead, PanelHead, Segmented, StatStrip, useStats } from '../components/Dash'
import { useMobile } from '../lib/media'
import { Heatmap } from '../components/Heatmap'
import { PixelAvatar } from '../components/Pixel'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Page } from '../components/Shell'
import { Empty, ErrorBox } from '../components/ui'
import { useApi, useApp, usePaged } from '../lib/app'
import { KIND_STYLE, ago, compact } from '../lib/format'
import { href } from '../lib/router'
import type { Page as PageOf, Project, Release } from '../lib/types'

// dayLabel names the local day a release landed on.
function dayLabel(unix: number): string {
  const d = new Date(unix * 1000)
  const now = new Date()
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86400000)
  if (diff <= 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: 'long' })
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
}

function groupByDay(items: Release[]) {
  const out: { label: string; items: Release[] }[] = []
  for (const r of items) {
    const label = dayLabel(r.at)
    const last = out[out.length - 1]
    if (last && last.label === label) last.items.push(r)
    else out.push({ label, items: [r] })
  }
  return out
}

function Pulse() {
  const s = useStats()
  return (
    <div className="stage p-5">
      <PanelHead icon={<Activity />} title="Shipping pulse" sub="Releases per day, every project" />
      <div className="mt-5 overflow-hidden">{s ? <Heatmap heat={s.heat} weeks={14} cell={13} gap={3} /> : <div className="h-[120px] animate-pulse rounded-[10px] bg-white/[0.04]" />}</div>
    </div>
  )
}

function Mix({ items }: { items: Release[] }) {
  const rows = useMemo(() => {
    const c: Record<string, number> = {}
    for (const r of items) c[r.kind] = (c[r.kind] ?? 0) + 1
    return Object.entries(c).sort((a, b) => b[1] - a[1])
  }, [items])
  if (!rows.length) return null
  const max = rows[0][1]
  return (
    <div className="stage p-5">
      <PanelHead icon={<PieChart />} title="Release mix" sub={`Across the ${items.length} releases shown`} />
      <div className="mt-5 space-y-3">
        {rows.map(([kind, n]) => {
          const k = KIND_STYLE[kind]
          return (
            <div key={kind}>
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-ink-200">
                  {k?.emoji} {k?.label ?? kind}
                </span>
                <span className="font-mono text-ink-400">{n}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${(n / max) * 100}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Trending() {
  const res = useApi<PageOf<Project>>('projects', { sort: 'trending', limit: 5 })
  const items = res.data?.items ?? []
  if (!items.length) return null
  return (
    <div className="stage p-5">
      <PanelHead icon={<Flame />} title="Trending" sub="Most active this week" right={<a href={href.explore()} className="pt-1 font-mono text-[10.5px] tracking-[0.12em] text-ink-400 uppercase hover:text-brand-300">All →</a>} />
      <div className="mt-4 space-y-1">
        {items.map((p, i) => (
          <a key={p.slug} href={href.project(p.slug)} className="flex items-center gap-3 rounded-[12px] p-2 transition hover:bg-white/[0.04]">
            <span className="w-4 font-mono text-[11px] text-ink-400">{i + 1}</span>
            <PixelAvatar seed={p.slug} size={34} rounded="rounded-[10px]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-ink-100">{p.name}</span>
              <span className="block truncate font-mono text-[11px] text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Upcoming'}</span>
            </span>
            <span className="font-mono text-[11px] text-brand-300">{p.streak}w</span>
          </a>
        ))}
      </div>
    </div>
  )
}

export function Feed() {
  const { address, connect, net } = useApp()
  const stats = useStats()
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [kind, setKind] = useState('')
  const following = scope === 'following' ? address ?? undefined : undefined
  const res = usePaged<Release>('feed', { kind, following, viewer: address ?? undefined }, 15)
  const groups = useMemo(() => groupByDay(res.items), [res.items])
  const mobile = useMobile()

  return (
    <Page>
      <div className="space-y-6 max-md:space-y-4">
        {mobile ? (
          <MobileHead eyebrow={`Streaming · ${net.label}`} title="Live" accent="feed" sub="Every release, newest first, read from the chain.">
            <StatStrip
              items={[
                ['This week', stats ? stats.releasesThisWeek : '—'],
                ['All time', stats ? compact(stats.releases) : '—'],
                ['Builders', stats ? compact(stats.builders) : '—'],
              ]}
            />
          </MobileHead>
        ) : (
        <PageHead
          icon={<Radio />}
          eyebrow={`Streaming · ${net.label}`}
          title="Live"
          accent="feed"
          sub="Every release on Shiplog, newest first. Each one is a signed transaction, so this feed is read straight from the chain."
          right={
            <div className="grid grid-cols-2 gap-2.5 lg:w-[340px]">
              <Metric label="This week" value={stats ? stats.releasesThisWeek : '—'} sub="releases shipped" accent />
              <Metric label="All time" value={stats ? compact(stats.releases) : '—'} sub={stats ? `from ${stats.builders} builders` : ' '} />
            </div>
          }
        />
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="stage flex flex-col gap-2.5 p-2.5 sm:flex-row sm:items-center">
              <Segmented<"all" | "following">
                value={scope}
                onChange={async (s) => {
                  if (s === 'following' && !address && !(await connect())) return
                  setScope(s)
                }}
                options={[
                  { id: 'all', label: 'Everyone' },
                  { id: 'following', label: <><Users /> Following</> },
                ]}
              />
              <span className="hidden h-6 w-px bg-white/10 sm:block" />
              <div className="scrollbar-none flex min-w-0 gap-1.5 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]">
                <Chip on={kind === ''} onClick={() => setKind('')}>
                  All types
                </Chip>
                {Object.entries(KIND_STYLE).map(([id, k]) => (
                  <Chip key={id} on={kind === id} onClick={() => setKind(id)}>
                    {k.emoji} {k.label}
                  </Chip>
                ))}
              </div>
            </div>

            {res.error && (
              <div className="mt-6">
                <ErrorBox message={res.error} />
              </div>
            )}

            <div className="relative mt-4">
              {res.items.length > 0 && <div className="absolute top-5 bottom-4 left-[15px] w-px max-md:hidden bg-gradient-to-b from-brand-400/30 via-white/[0.08] to-transparent" />}
              {groups.map((g) => (
                <section key={g.label} className="relative">
                  <div className="flex items-center gap-3 py-4">
                    <span className="relative z-10 grid size-[31px] place-items-center rounded-[10px] border border-brand-400/25 bg-ink-950 text-brand-300 max-md:size-7">
                      <CalendarDays className="size-3.5" />
                    </span>
                    <span className="font-mono text-[11.5px] font-medium tracking-[0.2em] text-ink-100 uppercase">{g.label}</span>
                    <span className="h-px flex-1 bg-white/[0.06]" />
                    <span className="font-mono text-[11px] text-ink-400">
                      {g.items.length} release{g.items.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="space-y-3 pl-11 max-md:pl-0">
                    {g.items.map((r) => (
                      <div key={`${r.slug}/${r.n}`} className="relative">
                        <span className="absolute top-8 -left-[33px] size-[9px] rounded-[3px] bg-brand-400 ring-4 ring-ink-950 max-md:hidden" />
                        <ReleaseCard r={r} showProject />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              {res.loading && res.items.length === 0 && (
                <div className="space-y-3 pt-4">
                  {[0, 1, 2, 3].map((i) => (
                    <ReleaseSkeleton key={i} />
                  ))}
                </div>
              )}
            </div>
            {!res.loading && res.items.length === 0 && !res.error && (
              <Empty
                title={scope === 'following' ? 'Nothing from the projects you follow' : 'No releases match'}
                body={scope === 'following' ? 'Follow projects to fill your feed with their releases.' : 'Try another type.'}
                action={
                  <a href={href.explore()} className="btn-ghost">
                    Find projects
                  </a>
                }
              />
            )}
            {!res.done && res.items.length > 0 && (
              <div className="mt-8 pl-11 text-center max-md:pl-0">
                <button className="btn-ghost" onClick={res.more} disabled={res.loading}>
                  {res.loading ? 'Loading…' : 'Load older releases'}
                </button>
              </div>
            )}
          </div>

          <aside className="hidden xl:block">
            <div className="space-y-4">
              <Pulse />
              <Mix items={res.items} />
              <Trending />
              <div className="stage p-5">
                <div className="display-sm text-[15px]">Shipping something?</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-400">Register your project, then post releases from Adena or straight from your realm's code.</p>
                <a href={href.new()} className="btn-primary mt-4 w-full">
                  Launch yours <ArrowRight className="size-4" />
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Page>
  )
}
