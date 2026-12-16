import { Coins, Crown, Flame, Heart, Rocket, Trophy, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { MobileHead, PageHead } from '../components/Dash'
import { useMobile } from '../lib/media'
import { PixelAvatar } from '../components/Pixel'
import { Page } from '../components/Shell'
import { CategoryBadge, Empty, ErrorBox } from '../components/ui'
import { useApi } from '../lib/app'
import { ago, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Page as PageOf, Project } from '../lib/types'

interface Board {
  id: 'streak' | 'loved' | 'supported' | 'releases'
  label: string
  icon: LucideIcon
  desc: string
  unit: string
  value(p: Project): number
  fmt(v: number): string
  rule: string
}

const BOARDS: Board[] = [
  {
    id: 'streak',
    label: 'Streaks',
    icon: Flame,
    desc: 'Weeks in a row with a release',
    unit: 'week streak',
    value: (p) => p.streak,
    fmt: (v) => `${v}w`,
    rule: 'A week runs Monday to Sunday, UTC. Ship at least once in a week to keep the streak alive; miss a whole week and it resets.',
  },
  {
    id: 'loved',
    label: 'Most loved',
    icon: Heart,
    desc: 'Reactions across all releases',
    unit: 'reactions',
    value: (p) => p.reactions,
    fmt: (v) => `${v}`,
    rule: 'Every 🚀 🔥 👏 ❤️ 👀 on any of a project’s releases counts once. Reactions toggle, so the count is always current.',
  },
  {
    id: 'supported',
    label: 'Most tipped',
    icon: Coins,
    desc: 'GNOT sent to the builder',
    unit: 'GNOT tipped',
    value: (p) => p.tips,
    fmt: (v) => gnot(v),
    rule: 'Tips go straight to the project owner in the same transaction. Shiplog keeps nothing; this is the running total.',
  },
  {
    id: 'releases',
    label: 'Most releases',
    icon: Rocket,
    desc: 'Releases recorded on-chain',
    unit: 'releases',
    value: (p) => p.releases,
    fmt: (v) => `${v}`,
    rule: 'Every release is a transaction, timestamped and signed. Releases can’t be edited or deleted, so this number only grows.',
  },
]

const PLACE = [
  { ring: 'ring-brand-400/60', text: 'text-brand-400', badge: 'bg-brand-400 text-ink-950', glow: 'bg-brand-400/[0.08]' },
  { ring: 'ring-ink-200/40', text: 'text-ink-100', badge: 'bg-ink-200 text-ink-950', glow: 'bg-white/[0.04]' },
  { ring: 'ring-amber-300/40', text: 'text-ink-100', badge: 'bg-amber-300 text-ink-950', glow: 'bg-amber-300/[0.05]' },
]

function Podium({ items, b }: { items: Project[]; b: Board }) {
  return (
    <div className="grid gap-4 md:grid-cols-3 md:items-end">
      {items.map((p, i) => {
        const s = PLACE[i]
        const first = i === 0
        return (
          <a
            key={p.slug}
            href={href.project(p.slug)}
            className={`stage group animate-fade-up flex flex-col items-center px-6 text-center transition duration-300 hover:-translate-y-1 ${
              first ? 'border-brand-400/25 py-10 md:order-2' : `py-8 ${i === 1 ? 'md:order-1' : 'md:order-3'}`
            }`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className={`pointer-events-none absolute -top-24 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full blur-3xl ${s.glow}`} />
            <span className={`absolute top-4 left-4 rounded-[8px] px-2 py-1 font-mono text-[11px] font-bold ${s.badge}`}>#{i + 1}</span>
            {first && <Crown className="absolute top-4 right-4 size-5 text-brand-400" />}
            <div className={`relative rounded-[22px] p-1.5 ring-2 ${s.ring}`}>
              <PixelAvatar seed={p.slug} size={first ? 96 : 76} rounded="rounded-[17px]" />
            </div>
            <div className="display-sm relative mt-5 max-w-full truncate text-[19px] group-hover:text-brand-300">{p.name}</div>
            <div className="relative mt-2">
              <CategoryBadge category={p.category} />
            </div>
            <div className={`display relative mt-6 tabular-nums ${first ? 'text-[52px]' : 'text-[42px]'} ${s.text}`} style={{ textTransform: 'none' }}>{b.fmt(b.value(p))}</div>
            <div className="relative mt-2 font-mono text-[10.5px] tracking-[0.18em] text-ink-400 uppercase">{b.unit}</div>
            <div className="relative mt-5 w-full border-t border-white/[0.06] pt-4 font-mono text-[11.5px] text-ink-400">
              {p.latest ? `${p.latest.version} · shipped ${ago(p.lastShipped)}` : 'Nothing shipped yet'}
            </div>
          </a>
        )
      })}
    </div>
  )
}

function MobileBoard({ items, b, board, setBoard }: { items: Project[]; b: Board; board: Board['id']; setBoard(id: Board['id']): void }) {
  return (
    <div className="space-y-4">
      <MobileHead eyebrow="Rankings · from the realm" title="Leader" accent="board" sub="Computed by the realm from on-chain activity." />
      <div className="scrollbar-none sticky top-[calc(56px+env(safe-area-inset-top))] z-10 -mx-4 flex gap-1.5 overflow-x-auto bg-ink-950/90 px-4 py-2 backdrop-blur-xl">
        {BOARDS.map((x) => {
          const on = x.id === board
          return (
            <button
              key={x.id}
              onClick={() => setBoard(x.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-[11px] px-3 py-2 text-[13px] font-semibold transition ${on ? 'bg-brand-400 text-ink-950' : 'border border-white/[0.08] text-ink-300'}`}
            >
              <x.icon className="size-4" /> {x.label}
            </button>
          )
        })}
      </div>
      {items.length > 0 && (
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[18px] border border-white/[0.08] bg-ink-950/80">
          {items.map((p, i) => {
            const s = PLACE[i]
            return (
              <a key={p.slug} href={href.project(p.slug)} className={`flex items-center gap-3 px-3.5 py-3 active:bg-white/[0.04] ${i === 0 ? 'bg-brand-400/[0.05]' : ''}`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-[8px] font-mono text-[11.5px] font-bold ${s ? s.badge : 'text-ink-400'}`}>{i + 1}</span>
                <PixelAvatar seed={p.slug} size={42} rounded="rounded-[12px]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-ink-100">{p.name}</span>
                    {i === 0 && <Crown className="size-3.5 shrink-0 text-brand-400" />}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Nothing shipped yet'}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={`display-sm block text-[19px] leading-none tabular-nums ${i === 0 ? 'text-brand-400' : ''}`}>{b.fmt(b.value(p))}</span>
                  <span className="mt-1 block font-mono text-[9px] tracking-[0.12em] text-ink-400 uppercase">{b.unit}</span>
                </span>
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}

const ROW = 'grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 px-5 sm:grid-cols-[2.5rem_minmax(0,1fr)_180px_96px]'

export function Leaderboard() {
  const [board, setBoard] = useState<Board['id']>('streak')
  const b = BOARDS.find((x) => x.id === board)!
  // "loved" sorts client-side from trending data; the realm sorts the rest.
  const res = useApi<PageOf<Project>>('projects', { sort: board === 'loved' ? 'trending' : board, limit: 50 })
  let items = res.data?.items ?? []
  if (board === 'loved') items = [...items].sort((x, y) => y.reactions - x.reactions)
  items = items.slice(0, 25)
  const lead = Math.max(1, items[0] ? b.value(items[0]) : 1)
  const rest = items.slice(3)
  const mobile = useMobile()

  return (
    <Page>
      <div className="space-y-6">
        {mobile ? (
          <MobileBoard items={items} b={b} board={board} setBoard={setBoard} />
        ) : (
        <PageHead icon={<Trophy />} eyebrow="Rankings · live from the realm" title="Leader" accent="board" sub="The builders who ship most often, and the projects people back. Every number here is computed by the realm from on-chain activity, not from a database someone can edit.">
          <div className="mt-8 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {BOARDS.map((x) => {
              const on = x.id === board
              return (
                <button
                  key={x.id}
                  onClick={() => setBoard(x.id)}
                  className={`flex items-start gap-3 rounded-[16px] border p-4 text-left transition ${
                    on ? 'border-brand-400/40 bg-brand-400/[0.06]' : 'border-white/[0.07] bg-ink-950/50 hover:border-white/20'
                  }`}
                >
                  <span className={`grid size-9 shrink-0 place-items-center rounded-[11px] ${on ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.05] text-ink-300'}`}>
                    <x.icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className={`display-sm block text-[14.5px] ${on ? 'text-ink-100' : 'text-ink-200'}`}>{x.label}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-ink-400">{x.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </PageHead>
        )}

        {res.error && <ErrorBox message={res.error} />}

        {!res.data && res.loading && (
          <div className="grid gap-4 md:grid-cols-3 max-md:hidden">
            {[0, 1, 2].map((i) => (
              <div key={i} className="stage h-[340px] animate-pulse" />
            ))}
          </div>
        )}
        {res.data && items.length === 0 && <Empty title="No projects yet" body="Register a project and it shows up here." action={<a href={href.new()} className="btn-primary">Launch yours</a>} />}
        {!mobile && items.length > 0 && <Podium key={board} items={items.slice(0, 3)} b={b} />}

        {!mobile && rest.length > 0 && (
          <section className="stage">
            <div className={`${ROW} border-b border-white/[0.06] py-3 font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase`}>
              <span>Rank</span>
              <span>Project</span>
              <span className="hidden sm:block">vs. leader</span>
              <span className="text-right">{b.unit}</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {rest.map((p, j) => {
                const v = b.value(p)
                return (
                  <a key={p.slug} href={href.project(p.slug)} className={`${ROW} animate-fade-up py-3.5 transition hover:bg-white/[0.03]`} style={{ animationDelay: `${j * 25}ms` }}>
                    <span className="font-mono text-sm text-ink-400">{String(j + 4).padStart(2, '0')}</span>
                    <span className="flex min-w-0 items-center gap-3.5">
                      <PixelAvatar seed={p.slug} size={40} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-semibold text-ink-100">{p.name}</span>
                          <span className="hidden sm:inline">
                            <CategoryBadge category={p.category} />
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[11.5px] text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Nothing shipped yet'}</span>
                      </span>
                    </span>
                    <span className="hidden h-1.5 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                      <span className="block h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${Math.max(3, (v / lead) * 100)}%` }} />
                    </span>
                    <span className="display-sm text-right text-[18px] tabular-nums">{b.fmt(v)}</span>
                  </a>
                )
              })}
            </div>
          </section>
        )}

        {items.length > 0 && (
          <div className="flex items-start gap-3 rounded-[16px] border border-white/[0.06] bg-ink-950/50 px-5 py-4 text-[13.5px] leading-relaxed text-ink-300">
            <b.icon className="mt-0.5 size-4 shrink-0 text-brand-400" />
            <span>
              <span className="font-semibold text-ink-100">How {b.label.toLowerCase()} are ranked. </span>
              {b.rule}
            </span>
          </div>
        )}
      </div>
    </Page>
  )
}
