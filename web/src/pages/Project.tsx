import { Bell, BellOff, CalendarDays, CheckCircle2, Circle, Coins, ExternalLink, Flame, Map, Pencil, Plus, Rocket, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { EditProjectModal, ShipModal } from '../components/Forms'
import { Heatmap } from '../components/Heatmap'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Page } from '../components/Shell'
import { TipModal } from '../components/Tip'
import { Avatar, CategoryBadge, Empty, ErrorBox, Skeleton, StatTile } from '../components/ui'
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
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Map className="size-4 text-brand-400" /> Roadmap
        </h3>
        {items.length > 0 && <span className="text-xs text-ink-400">{pct}% shipped</span>}
      </div>
      {items.length > 0 && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-orange-500 transition-all" style={{ width: `${pct}%` }} />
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
  const { address, tx } = useApp()
  const detail = useApi<ProjectDetail>(`project/${slug}`, { viewer: address ?? undefined })
  const releases = usePaged<Release>(`releases/${slug}`, { viewer: address ?? undefined }, 10)
  const [shipping, setShipping] = useState(false)
  const [editing, setEditing] = useState(false)
  const [tipping, setTipping] = useState(false)

  if (detail.error) {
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
        <div className="flex items-center gap-5">
          <Skeleton className="size-20 rounded-[12px]" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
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
      <section className="flex flex-col gap-6 md:flex-row md:items-start">
        <Avatar seed={p.slug} label={p.name} size={84} rounded="rounded-[12px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="display text-[clamp(2rem,4vw,2.9rem)]">{p.name}</h1>
            <CategoryBadge category={p.category} />
            {p.realmPath && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/10 px-2 py-0.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-400/20 ring-inset">
                <ShieldCheck className="size-3.5" /> Realm-owned
              </span>
            )}
          </div>
          {p.tagline && <p className="mt-2 max-w-2xl text-lg text-ink-300">{p.tagline}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-400">
            <span className="font-mono">/{p.slug}</span>
            <a href={href.builder(p.owner)} className="hover:text-ink-100">
              by <span className="font-mono">{p.realmPath || short(p.owner)}</span>
            </a>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> since {date(p.created)}
            </span>
            {p.link && (
              <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-brand-300 hover:text-brand-200">
                {p.link.replace(/^https?:\/\//, '').replace(/\/$/, '')} <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.canPost && (
            <button className="btn-primary" onClick={() => setShipping(true)}>
              <Rocket className="size-4" /> Ship a release
            </button>
          )}
          {isOwner && (
            <button className="btn-ghost" onClick={() => setEditing(true)} aria-label="Edit project">
              <Pencil className="size-4" /> Edit
            </button>
          )}
          {!isOwner && (
            <>
              <button className={d.following ? 'btn-ghost' : 'btn-primary'} onClick={() => tx(d.following ? `Unfollowed ${p.name}` : `Following ${p.name}`, d.following ? 'Unfollow' : 'Follow', [p.slug])}>
                {d.following ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                {d.following ? 'Following' : 'Follow'}
              </button>
              {!p.realmPath && (
                <button className="btn-ghost border-emerald-400/20 text-emerald-300 hover:border-emerald-400/40" onClick={() => setTipping(true)}>
                  <Coins className="size-4" /> Tip
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatTile label="Streak" icon={<Flame className="size-3.5" />} value={`${p.streak}w`} accent={p.streak > 0} />
        <StatTile label="Releases" value={p.releases} />
        <StatTile label="Followers" icon={<Users className="size-3.5" />} value={p.followers} />
        <StatTile label="Reactions" value={p.reactions} />
        <StatTile label="Tipped" icon={<Coins className="size-3.5" />} value={`${gnot(p.tips)} GNOT`} />
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <h2 className="display-sm mb-4 text-xl">Releases</h2>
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

        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="label mb-4">Shipping activity</h3>
            <Heatmap heat={d.heat} weeks={17} />
            <div className="mt-4 flex justify-between border-t border-white/[0.06] pt-3 text-xs text-ink-400">
              <span>
                Best streak <span className="font-semibold text-ink-200">{p.bestStreak}w</span>
              </span>
              <span>Weeks run Monday to Sunday, UTC</span>
            </div>
          </div>
          <Roadmap slug={p.slug} items={d.roadmap} canEdit={d.canPost} latestN={latestN} />
          {d.maintainers.length > 0 && (
            <div className="card p-5">
              <h3 className="label mb-3">Maintainers</h3>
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

      <ShipModal open={shipping} onClose={() => setShipping(false)} project={p} />
      <EditProjectModal open={editing} onClose={() => setEditing(false)} project={p} maintainers={d.maintainers} />
      <TipModal open={tipping} onClose={() => setTipping(false)} slug={p.slug} n={0} name={p.name} />
    </Page>
  )
}
