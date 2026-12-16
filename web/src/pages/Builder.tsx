import { Award, Check, Copy, Lock, Plus, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Glow, Metric, PanelHead } from '../components/Dash'
import { PixelAvatar } from '../components/Pixel'
import { ProjectCard, ProjectSkeleton } from '../components/ProjectCard'
import { Page } from '../components/Shell'
import { Empty, Skeleton } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { gnot, short } from '../lib/format'
import { href } from '../lib/router'
import type { Builder, Meta } from '../lib/types'

export function BuilderPage({ addr }: { addr: string }) {
  const { address } = useApp()
  const b = useApi<Builder>(`builder/${addr}`)
  const meta = useApi<Meta>('meta')
  const [copied, setCopied] = useState(false)
  const me = address === addr

  if (b.error) {
    return (
      <Page>
        <Empty title="Invalid address" body="This isn't a valid Gno.land address." />
      </Page>
    )
  }
  const d = b.data
  const earned = new Set(d?.achievements ?? [])
  const all = meta.data?.achievements ?? []
  const pct = all.length ? Math.round((earned.size / all.length) * 100) : 0
  // Unlocked first, in the realm's order.
  const badges = [...all.filter((a) => earned.has(a.id)), ...all.filter((a) => !earned.has(a.id))]

  return (
    <Page>
      <div className="space-y-6">
        <section className="stage animate-fade-up">
          <Glow />
          <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8 lg:p-10">
            <div className="rounded-[22px] p-1.5 ring-1 ring-white/10">
              <PixelAvatar seed={addr} size={92} rounded="rounded-[17px]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-300 uppercase">
                <UserRound className="size-3.5 text-brand-400" />
                {me ? 'Your profile' : 'Builder'}
                {d && d.joined > 0 && <span className="text-ink-400">· builder #{d.joined}</span>}
              </div>
              <h1 className="display mt-3 text-[clamp(2.2rem,4.6vw,3.4rem)] normal-case" style={{ textTransform: 'none' }}>
                {short(addr)}
              </h1>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(addr)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
                className="group mt-3 inline-flex max-w-full items-center gap-2 rounded-[10px] border border-white/[0.07] bg-ink-950/60 px-3 py-1.5 font-mono text-[12px] text-ink-300 transition hover:border-white/20 hover:text-ink-100"
                aria-label="Copy address"
              >
                <span className="truncate">{addr}</span>
                {copied ? <Check className="size-3.5 shrink-0 text-brand-400" /> : <Copy className="size-3.5 shrink-0 text-ink-400 group-hover:text-ink-100" />}
              </button>
            </div>
            {me && (
              <a href={href.new()} className="btn-primary h-11 self-start sm:self-center">
                <Plus className="size-4" /> Launch a project
              </a>
            )}
          </div>
          <div className="relative grid grid-cols-2 gap-2.5 border-t border-white/[0.06] p-3 sm:p-4 md:grid-cols-5">
            {d ? (
              <>
                <Metric label="Shipped" value={d.shipped} sub="releases" accent />
                <Metric label="Best streak" value={`${d.bestStreak}w`} sub="weeks in a row" />
                <Metric label="Reactions" value={d.reactions} sub="on their releases" />
                <Metric label="Tips received" value={gnot(d.received)} sub="GNOT" />
                <Metric label="Tips given" value={gnot(d.given)} sub="GNOT" />
              </>
            ) : (
              Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[92px] rounded-[14px]" />)
            )}
          </div>
        </section>

        <section className="stage p-6 sm:p-7">
          <PanelHead
            icon={<Award />}
            title="Achievements"
            sub="Earned on-chain by shipping, streaks and support"
            right={
              <span className="pt-1 font-mono text-[12px] text-ink-300">
                <span className="text-brand-300">{earned.size}</span> / {all.length}
              </span>
            }
          />
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {badges.map((a) => {
              const on = earned.has(a.id)
              return (
                <div key={a.id} className={`relative rounded-[16px] border p-4 transition ${on ? 'border-brand-400/25 bg-brand-400/[0.04]' : 'border-white/[0.06] bg-ink-950/40'}`}>
                  {on ? <Check className="absolute top-3.5 right-3.5 size-3.5 text-brand-400" /> : <Lock className="absolute top-3.5 right-3.5 size-3.5 text-ink-600" />}
                  <div className={`grid size-12 place-items-center rounded-[13px] text-[24px] ${on ? 'bg-ink-950 ring-1 ring-brand-400/30' : 'bg-white/[0.03] opacity-40 grayscale'}`}>{a.emoji}</div>
                  <div className={`mt-3.5 text-[13.5px] font-semibold ${on ? 'text-ink-100' : 'text-ink-400'}`}>{a.name}</div>
                  <div className={`mt-0.5 text-[12px] leading-snug ${on ? 'text-ink-300' : 'text-ink-400/70'}`}>{a.desc}</div>
                </div>
              )
            })}
            {!all.length && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[136px] rounded-[16px]" />)}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between px-1">
            <div>
              <div className="eyebrow">Shiplogs</div>
              <h2 className="display-sm mt-2.5 text-[22px]">
                Projects {d && <span className="text-ink-400">· {d.projects.length}</span>}
              </h2>
            </div>
          </div>
          {d && d.projects.length === 0 && (
            <Empty
              title="No projects yet"
              body={me ? 'Register your first project to start your shiplog.' : 'This builder has not registered a project.'}
              action={
                me && (
                  <a href={href.new()} className="btn-primary">
                    Launch a project
                  </a>
                )
              }
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d?.projects.map((p) => <ProjectCard key={p.slug} p={p} />)}
            {!d && [0, 1, 2].map((i) => <ProjectSkeleton key={i} />)}
          </div>
        </section>

        {d && d.following.length > 0 && (
          <section className="stage p-6">
            <div className="label">Following · {d.following.length}</div>
            <div className="flex flex-wrap gap-2">
              {d.following.map((s) => (
                <a key={s} href={href.project(s)} className="inline-flex items-center gap-2 rounded-[11px] border border-white/[0.08] bg-ink-950/50 py-1.5 pr-3.5 pl-1.5 text-[13px] text-ink-200 transition hover:border-white/20 hover:text-ink-100">
                  <PixelAvatar seed={s} size={24} rounded="rounded-[7px]" /> {s}
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </Page>
  )
}
