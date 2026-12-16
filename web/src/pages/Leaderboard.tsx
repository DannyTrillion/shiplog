import { Coins, Flame, Heart, Rocket, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Page } from '../components/Shell'
import { Avatar, CategoryBadge, ErrorBox } from '../components/ui'
import { useApi } from '../lib/app'
import { ago, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Page as PageOf, Project } from '../lib/types'

const BOARDS = [
  { id: 'streak', label: 'Streaks', icon: Flame, metric: (p: Project) => `${p.streak}w`, sub: (p: Project) => `best ${p.bestStreak}w` },
  { id: 'loved', label: 'Most loved', icon: Heart, metric: (p: Project) => `${p.reactions}`, sub: () => 'reactions' },
  { id: 'supported', label: 'Most tipped', icon: Coins, metric: (p: Project) => gnot(p.tips), sub: () => 'GNOT' },
  { id: 'releases', label: 'Most releases', icon: Rocket, metric: (p: Project) => `${p.releases}`, sub: () => 'releases' },
] as const

const MEDAL = ['🥇', '🥈', '🥉']

export function Leaderboard() {
  const [board, setBoard] = useState<(typeof BOARDS)[number]['id']>('streak')
  const b = BOARDS.find((x) => x.id === board)!
  // "loved" sorts client-side from trending data; the realm sorts the rest.
  const res = useApi<PageOf<Project>>('projects', { sort: board === 'loved' ? 'trending' : board, limit: 50 })
  let items = res.data?.items ?? []
  if (board === 'loved') items = [...items].sort((x, y) => y.reactions - x.reactions)
  items = items.slice(0, 25)

  return (
    <Page>
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-[12px] bg-gradient-to-br from-brand-400/25 to-orange-500/10 text-brand-300">
            <Trophy className="size-7" />
          </div>
          <h1 className="display mt-4 text-[clamp(2rem,4vw,2.9rem)]">Leaderboard</h1>
          <p className="mt-2 text-ink-400">The builders who ship most often, and the projects people love.</p>
        </div>

        <div className="mx-auto mt-8 flex w-fit flex-wrap justify-center gap-1 rounded-[12px] border border-white/[0.07] bg-ink-900 p-1">
          {BOARDS.map((x) => (
            <button
              key={x.id}
              onClick={() => setBoard(x.id)}
              className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-sm font-semibold transition ${board === x.id ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}
            >
              <x.icon className="size-4" /> {x.label}
            </button>
          ))}
        </div>

        {res.error && <div className="mt-6"><ErrorBox message={res.error} /></div>}
        <div className="card mt-8 divide-y divide-white/[0.05] overflow-hidden">
          {items.map((p, i) => (
            <a key={p.slug} href={href.project(p.slug)} className="animate-fade-up flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.03]" style={{ animationDelay: `${i * 25}ms` }}>
              <div className="w-8 text-center font-mono text-sm text-ink-400">{MEDAL[i] ? <span className="text-xl">{MEDAL[i]}</span> : i + 1}</div>
              <Avatar seed={p.slug} label={p.name} size={40} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold text-ink-100">{p.name}</span>
                  <CategoryBadge category={p.category} />
                </div>
                <div className="mt-0.5 truncate text-xs text-ink-400">
                  {p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'Nothing shipped yet'}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-lg font-bold tabular-nums ${i < 3 ? 'text-gradient' : 'text-ink-100'}`}>{b.metric(p)}</div>
                <div className="text-[11px] tracking-wider text-ink-400 uppercase">{b.sub(p)}</div>
              </div>
            </a>
          ))}
          {!res.data &&
            res.loading &&
            Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="h-10 flex-1 animate-pulse rounded-[8px] bg-white/[0.04]" />
              </div>
            ))}
          {res.data && items.length === 0 && <div className="px-5 py-12 text-center text-sm text-ink-400">No projects yet.</div>}
        </div>
      </div>
    </Page>
  )
}
