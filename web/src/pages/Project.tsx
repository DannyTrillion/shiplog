import { Bell, BellOff, CalendarDays, CheckCircle2, Circle, Coins, ExternalLink, Flame, Map, Pencil, Plus, Rocket, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Glow, Metric, PanelHead, Segmented, StatStrip } from '../components/Dash'
import { useMobile } from '../lib/media'
import { isFresh, takeShipNext } from '../lib/fresh'
import { EditProjectModal } from '../components/Forms'
import { ShipComposer } from '../components/ShipComposer'
import { Heatmap } from '../components/Heatmap'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Page } from '../components/Shell'
import { TipModal } from '../components/Tip'
import { Avatar, CategoryBadge, Empty, ErrorBox, Skeleton } from '../components/ui'
import { useApi, useApp, usePaged } from '../lib/app'
import { date, gnot, short } from '../lib/format'
import { href } from '../lib/router'
import type { ProjectDetail, Release, RoadmapItem } from '../lib/types'

function Roadmap({ slug, items, canEdit, latestN }: { slug: string; items: RoadmapItem[]; canEdit: boolean; latestN: number }) {
  const { tx } = useApp()
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const open = items.filter((i) => !i.done)
  const done = items.filter((i) => i.done)
  const pct = items.length ? Math.round((done.length / items.length) * 100) : 0

  const add = async () => {
    if (!title.trim()) return
    setBusy(true)
    if (await tx('Added to roadmap', 'AddRoadmapItem', [slug, title.trim()])) setTitle('')
    setBusy(false)
  }

  if (!items.length && !canEdit) return null
  return (
    <div className="stage p-5">
      <PanelHead icon={<Map />} title="Roadmap" sub="What's planned next" right={items.length > 0 && <span className="pt-1 font-mono text-[11px] text-brand-300">{pct}%</span>} />
      {items.length > 0 && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      <ul className="mt-4 space-y-1">
        {[...open, ...done].map((it) => (
          <li key={it.id} className="group flex items-start gap-2.5 rounded-[8px] px-1 py-1.5">
            {it.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" /> : <Circle className="mt-0.5 size-4 shrink-0 text-ink-400" />}
            <div className="min-w-0 flex-1 text-sm">
              <span className={it.done ? 'text-ink-400 line-through decoration-ink-400/50' : 'text-ink-100'}>{it.title}</span>
              {it.done && it.shippedIn > 0 && (
                <a href={href.release(slug, it.shippedIn)} className="ml-1.5 text-xs font-medium text-brand-300 hover:text-brand-200">
                  shipped in #{it.shippedIn}
                </a>
              )}
            </div>
            {canEdit && (
              <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100">
                {!it.done && (
                  <button
                    title={latestN ? `Mark done, shipped in release #${latestN}` : 'Mark done'}
                    onClick={() => tx('Roadmap item done', 'CompleteRoadmapItem', [slug, it.id, latestN])}
                    className="rounded-[8px] p-1 text-ink-400 hover:bg-white/5 hover:text-emerald-300"
                  >
                    <CheckCircle2 className="size-3.5" />
                  </button>
                )}
                <button title="Remove" onClick={() => tx('Roadmap item removed', 'RemoveRoadmapItem', [slug, it.id])} className="rounded-[8px] p-1 text-ink-400 hover:bg-white/5 hover:text-rose-300">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!items.length && <p className="mt-2 text-sm text-ink-400">Share what you're building next.</p>}
      {canEdit && (
        <div className="mt-3 flex gap-2">
          <input className="input py-2" placeholder="Add a planned item" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn-ghost px-3" onClick={add} disabled={busy || !title.trim()} aria-label="Add">
            <Plus className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export function ProjectPage({ slug }: { slug: string }) {
  const { address, tx, refresh } = useApp()
  const detail = useApi<ProjectDetail>(`project/${slug}`, { viewer: address ?? undefined })
  const releases = usePaged<Release>(`releases/${slug}`, { viewer: address ?? undefined }, 10)
  const [shipping, setShipping] = useState(false)
  const mobile = useMobile()
  const [pane, setPane] = useState<'releases' | 'roadmap' | 'activity'>('releases')
  const [editing, setEditing] = useState(false)
  const [tipping, setTipping] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // A project registered moments ago may not be served yet: retry quietly.
  const syncing = !!detail.error && isFresh(slug) && attempt < 12
  useEffect(() => {
    if (!syncing) return
    const t = setTimeout(() => {
      setAttempt((a) => a + 1)
      refresh()
    }, 1500)
    return () => clearTimeout(t)
  }, [syncing, attempt, refresh])

  // Arriving from the launch popup's "Ship your first release".
  const canPost = !!detail.data?.canPost
  useEffect(() => {
    if (canPost && takeShipNext(slug)) setShipping(true)
  }, [canPost, slug])

  if (detail.error && !syncing) {
    return (
      <Page>
        <Empty
          title="Project not found"
          body={`No project has the slug “${slug}” on this network.`}
          action={
            <a className="btn-ghost" href={href.explore()}>
              Explore projects
            </a>
          }
        />
      </Page>
    )
  }
  const d = detail.data
  if (!d) {
    return (
      <Page>
        <div className="stage flex items-center gap-5 p-8">
          <Skeleton className="size-20 rounded-[16px]" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
            {syncing && <div className="font-mono text-[11px] tracking-[0.16em] text-brand-300 uppercase">Syncing with the chain…</div>}
          </div>
        </div>
        <div className="mt-10 space-y-3">
          <ReleaseSkeleton />
          <ReleaseSkeleton />
        </div>
      </Page>
    )
  }
  const p = d.project
  const isOwner = address === p.owner
  const latestN = p.latest?.n ?? 0

  return (
    <Page>
      <section className="stage animate-fade-up">
        <Glow />
        <div className="relative flex flex-col gap-6 p-6 max-md:gap-4 max-md:p-5 sm:p-8 md:flex-row md:items-start lg:p-10">
          <div className="w-fit rounded-[22px] p-1.5 ring-1 ring-white/10 max-md:rounded-[18px] max-md:p-1">
            <Avatar seed={p.slug} label={p.name} size={mobile ? 60 : 92} rounded="rounded-[17px]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={p.category} />
              {p.realmPath && (
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-sky-400/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300 ring-1 ring-sky-400/20 ring-inset">
                  <ShieldCheck className="size-3.5" /> Realm-owned
                </span>
              )}
              <span className="font-mono text-[11px] text-ink-400">/{p.slug}</span>
            </div>
            <h1 className="display mt-3 text-[clamp(2.2rem,4.6vw,3.4rem)] max-md:text-[30px]">{p.name}</h1>
            {p.tagline && <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-ink-200 max-md:mt-2 max-md:text-[15px]">{p.tagline}</p>}
            <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-ink-400 max-md:mt-3 [&_a]:min-w-0 [&_a]:max-w-full [&_span.font-mono]:truncate">
              <a href={href.builder(p.owner)} className="inline-flex items-center gap-2 hover:text-ink-100">
                <Avatar seed={p.owner} size={20} rounded="rounded-[6px]" />
                <span className="font-mono">{p.realmPath || short(p.owner)}</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" /> since {date(p.created)}
              </span>
              {p.link && (
                <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-brand-300 hover:text-brand-200">
                  {p.link.replace(/^https?:\/\//, '').replace(/\/$/, '')} <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-2 max-md:[&>button:only-child]:col-span-2 max-md:[&_button]:w-full">
            {d.canPost && (
              <button className="btn-primary h-11" onClick={() => setShipping(true)}>
                <Rocket className="size-4" /> Ship a release
              </button>
            )}
            {isOwner && (
              <button className="btn-ghost h-11" onClick={() => setEditing(true)} aria-label="Edit project">
                <Pencil className="size-4" /> Edit
              </button>
            )}
            {!isOwner && (
              <>
                <button className={`${d.following ? 'btn-ghost' : 'btn-primary'} h-11`} onClick={() => tx(d.following ? `Unfollowed ${p.name}` : `Following ${p.name}`, d.following ? 'Unfollow' : 'Follow', [p.slug])}>
                  {d.following ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                  {d.following ? 'Following' : 'Follow'}
                </button>
                {!p.realmPath && (
                  <button className="btn-ghost h-11 text-emerald-300" onClick={() => setTipping(true)}>
                    <Coins className="size-4" /> Tip
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {mobile ? (
          <div className="relative border-t border-white/[0.06] p-3">
            <StatStrip items={[['Streak', `${p.streak}w`], ['Ships', p.releases], ['Fans', p.followers], ['Loves', p.reactions], ['GNOT', gnot(p.tips)]]} />
          </div>
        ) : (
        <div className="relative grid grid-cols-2 gap-2.5 border-t border-white/[0.06] p-3 sm:p-4 md:grid-cols-5">
          <Metric label="Streak" value={`${p.streak}w`} sub={`best ${p.bestStreak}w`} accent={p.streak > 0} />
          <Metric label="Releases" value={p.releases} sub={p.latest ? `latest ${p.latest.version}` : 'none yet'} />
          <Metric label="Followers" value={p.followers} />
          <Metric label="Reactions" value={p.reactions} />
          <Metric label="Tipped" value={gnot(p.tips)} sub="GNOT" />
        </div>
        )}
      </section>

      {mobile && (
        <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-10 -mx-4 mt-4 bg-ink-950/90 px-4 py-2 backdrop-blur-xl [&>div]:w-full [&_button]:flex-1 [&_button]:justify-center">
          <Segmented<'releases' | 'roadmap' | 'activity'>
            value={pane}
            onChange={setPane}
            options={[
              { id: 'releases', label: `Releases · ${p.releases}` },
              { id: 'roadmap', label: 'Roadmap' },
              { id: 'activity', label: 'Activity' },
            ]}
          />
        </div>
      )}

      <div className="mt-8 grid gap-6 max-md:mt-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={mobile && pane !== 'releases' ? 'hidden' : ''}>
          <div className="mb-4 flex items-end justify-between px-1 max-md:hidden"><div><div className="eyebrow">Changelog</div><h2 className="display-sm mt-2.5 text-[22px]">Releases <span className="text-ink-400">· {p.releases}</span></h2></div></div>
          {releases.error && <ErrorBox message={releases.error} />}
          <div className="space-y-3">
            {releases.items.map((r) => (
              <ReleaseCard key={r.n} r={r} owner={p.owner} />
            ))}
            {releases.loading && releases.items.length === 0 && [0, 1].map((i) => <ReleaseSkeleton key={i} />)}
          </div>
          {!releases.loading && releases.items.length === 0 && (
            <Empty
              icon={<Rocket className="size-5" />}
              title="Nothing shipped yet"
              body={d.canPost ? 'Post your first release. It takes one transaction.' : 'Follow to hear when the first release lands.'}
              action={
                d.canPost && (
                  <button className="btn-primary" onClick={() => setShipping(true)}>
                    Ship the first release
                  </button>
                )
              }
            />
          )}
          {!releases.done && releases.items.length > 0 && (
            <div className="mt-6 text-center">
              <button className="btn-ghost" onClick={releases.more} disabled={releases.loading}>
                Older releases
              </button>
            </div>
          )}
        </section>

        <aside className={`space-y-6 ${mobile && pane === 'releases' ? 'hidden' : ''}`}>
          <div className={`stage p-5 ${mobile && pane !== 'activity' ? 'hidden' : ''}`}>
            <PanelHead icon={<Flame />} title="Shipping activity" sub="Releases per day" />
            <div className="mt-5" />
            <Heatmap heat={d.heat} weeks={17} />
            <div className="mt-4 flex justify-between border-t border-white/[0.06] pt-3 text-xs text-ink-400">
              <span>
                Best streak <span className="font-semibold text-ink-200">{p.bestStreak}w</span>
              </span>
              <span>Weeks run Monday to Sunday, UTC</span>
            </div>
          </div>
          <div className={mobile && pane !== 'roadmap' ? 'hidden' : ''}>
            <Roadmap slug={p.slug} items={d.roadmap} canEdit={d.canPost} latestN={latestN} />
          </div>
          {d.maintainers.length > 0 && (!mobile || pane === 'activity') && (
            <div className="stage p-5">
              <PanelHead icon={<Users />} title="Maintainers" sub="Can post releases too" />
              <div className="mt-4" />
              <div className="space-y-2">
                {d.maintainers.map((m) => (
                  <a key={m} href={href.builder(m)} className="flex items-center gap-2 font-mono text-xs text-ink-300 hover:text-ink-100">
                    <Avatar seed={m} label={m.slice(2, 4)} size={22} rounded="rounded-[8px]" /> {short(m)}
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ShipComposer open={shipping} onClose={() => setShipping(false)} project={p} />
      <EditProjectModal open={editing} onClose={() => setEditing(false)} project={p} maintainers={d.maintainers} />
      <TipModal open={tipping} onClose={() => setTipping(false)} slug={p.slug} n={0} name={p.name} />
    </Page>
  )
}
