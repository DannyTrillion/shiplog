import { Check, Copy, Lock } from 'lucide-react'
import { useState } from 'react'
import { ProjectCard } from '../components/ProjectCard'
import { Page } from '../components/Shell'
import { Avatar, Empty, Skeleton, StatTile } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { gnot } from '../lib/format'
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

  return (
    <Page>
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar seed={addr} label={addr.slice(2, 4)} size={84} rounded="rounded-[12px]" />
        <div className="min-w-0">
          <div className="text-sm font-medium text-brand-300">{me ? 'Your profile' : 'Builder'}</div>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="truncate font-mono text-xl font-semibold sm:text-2xl">{addr}</h1>
            <button
              onClick={() => {
                navigator.clipboard.writeText(addr)
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
              className="rounded-[8px] p-1.5 text-ink-400 hover:bg-white/5 hover:text-ink-100"
              aria-label="Copy address"
            >
              {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
            </button>
          </div>
          {d && d.joined > 0 && <div className="mt-1 text-sm text-ink-400">Builder #{d.joined} on Shiplog</div>}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        {d ? (
          <>
            <StatTile label="Shipped" value={d.shipped} accent />
            <StatTile label="Best streak" value={`${d.bestStreak}w`} />
            <StatTile label="Reactions" value={d.reactions} />
            <StatTile label="Tips received" value={`${gnot(d.received)} GNOT`} />
            <StatTile label="Tips given" value={`${gnot(d.given)} GNOT`} />
          </>
        ) : (
          Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-[78px] rounded-[12px]" />)
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="display-sm text-xl">Achievements</h2>
          <span className="text-sm text-ink-400">
            {earned.size} / {all.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {all.map((a) => {
            const on = earned.has(a.id)
            return (
              <div
                key={a.id}
                className={`card relative p-4 text-center transition ${on ? 'border-brand-400/25 bg-gradient-to-b from-brand-400/[0.08] to-transparent' : 'opacity-50'}`}
              >
                {!on && <Lock className="absolute top-3 right-3 size-3.5 text-ink-400" />}
                <div className={`text-3xl ${on ? '' : 'grayscale'}`}>{a.emoji}</div>
                <div className="mt-2 text-sm font-semibold">{a.name}</div>
                <div className="mt-0.5 text-xs text-ink-400">{a.desc}</div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="display-sm mb-4 text-xl">Projects</h2>
        {d && d.projects.length === 0 && (
          <Empty
            title="No projects yet"
            body={me ? 'Register your first project to start your shiplog.' : 'This builder has not registered a project.'}
            action={
              me && (
                <a href={href.new()} className="btn-primary">
                  Register a project
                </a>
              )
            }
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d?.projects.map((p) => <ProjectCard key={p.slug} p={p} />)}</div>
      </section>

      {d && d.following.length > 0 && (
        <section className="mt-12">
          <h2 className="display-sm mb-4 text-xl">Following</h2>
          <div className="flex flex-wrap gap-2">
            {d.following.map((s) => (
              <a key={s} href={href.project(s)} className="inline-flex items-center gap-2 rounded-full border border-white/10 py-1 pr-3 pl-1 text-sm text-ink-200 hover:border-white/20">
                <Avatar seed={s} label={s} size={24} rounded="rounded-full" /> {s}
              </a>
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}
