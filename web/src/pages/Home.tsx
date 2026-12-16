import { ArrowRight, Code2, Coins, Flame, Map, Rocket, Sparkles, Trophy } from 'lucide-react'
import { Page } from '../components/Shell'
import { Heatmap } from '../components/Heatmap'
import { ProjectCard, ProjectSkeleton } from '../components/ProjectCard'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Empty, ErrorBox, SectionTitle } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { CATEGORY_LABEL, compact, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Page as PageOf, Project, Release, Stats } from '../lib/types'

function Hero({ stats }: { stats?: Stats }) {
  const tiles = [
    { v: stats ? compact(stats.projects) : '—', l: 'Projects' },
    { v: stats ? compact(stats.releases) : '—', l: 'Releases' },
    { v: stats ? compact(stats.builders) : '—', l: 'Builders' },
    { v: stats ? gnot(stats.tips) : '—', l: 'GNOT tipped' },
  ]
  return (
    <section className="relative -mx-4 overflow-hidden px-4 pt-6 pb-14 sm:-mx-6 sm:px-6 sm:pt-12">
      <div className="grid-lines pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-3xl text-center">
        <a
          href={href.feed()}
          className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-brand-400/20 bg-brand-400/[0.06] py-1 pr-3 pl-1.5 text-xs font-medium text-brand-200 transition hover:border-brand-400/40"
        >
          <span className="relative flex size-2 items-center justify-center">
            <span className="absolute size-2 animate-ping rounded-full bg-brand-400/70" />
            <span className="size-1.5 rounded-full bg-brand-400" />
          </span>
          {stats ? `${stats.releasesThisWeek} releases shipped this week` : 'Live on Gno.land'}
          <ArrowRight className="size-3" />
        </a>
        <h1 className="animate-fade-up mt-6 text-4xl font-extrabold tracking-tight text-balance sm:text-6xl" style={{ animationDelay: '60ms' }}>
          Ship in public.
          <br />
          <span className="text-gradient">Every release on-chain.</span>
        </h1>
        <p className="animate-fade-up mx-auto mt-5 max-w-xl text-base text-pretty text-ink-300 sm:text-lg" style={{ animationDelay: '120ms' }}>
          Shiplog is the changelog for everything built on Gno.land. Post releases, keep a public roadmap, build a shipping streak and get
          tipped in GNOT by the people who use what you make.
        </p>
        <div className="animate-fade-up mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: '180ms' }}>
          <a href={href.new()} className="btn-primary px-5 py-3 text-[15px]">
            <Rocket className="size-4" /> Start your shiplog
          </a>
          <a href={href.explore()} className="btn-ghost px-5 py-3 text-[15px]">
            Explore projects
          </a>
        </div>
      </div>
      <div className="animate-fade-up relative mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4" style={{ animationDelay: '240ms' }}>
        {tiles.map((t) => (
          <div key={t.l} className="card px-4 py-4 text-center">
            <div className="text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">{t.v}</div>
            <div className="mt-0.5 text-xs font-medium tracking-wider text-ink-400 uppercase">{t.l}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

const FEATURES = [
  { icon: Rocket, title: 'Releases as transactions', body: 'Version, type, markdown notes and a commit link. Time and author are proven by the chain.' },
  { icon: Map, title: 'Public roadmap', body: 'Plan in the open, then tick items off with the release that shipped them.' },
  { icon: Flame, title: 'Streaks & achievements', body: 'Ship every week to grow your streak. Unlock badges as you build a track record.' },
  { icon: Coins, title: 'Tips in GNOT', body: 'Fans tip a release and the GNOT lands in your wallet in the same transaction.' },
]

export function Home() {
  const { net } = useApp()
  const stats = useApi<Stats>('stats')
  const trending = useApi<PageOf<Project>>('projects', { sort: 'trending', limit: 6 })
  const feed = useApi<PageOf<Release>>('feed', { limit: 5 })

  return (
    <Page>
      <Hero stats={stats.data} />
      {stats.error && <ErrorBox message={`${stats.error}. Switch networks in the top bar, or check back soon.`} />}

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section>
          <SectionTitle
            icon={<Sparkles className="size-4" />}
            title="Just shipped"
            sub="The latest releases across Gno.land"
            action={
              <a href={href.feed()} className="text-sm font-medium text-ink-400 hover:text-ink-100">
                Live feed →
              </a>
            }
          />
          <div className="space-y-3">
            {feed.data?.items.map((r) => <ReleaseCard key={`${r.slug}/${r.n}`} r={r} showProject />)}
            {!feed.data && feed.loading && [0, 1, 2].map((i) => <ReleaseSkeleton key={i} />)}
            {feed.data?.items.length === 0 && <Empty title="No releases yet" body="Be the first to ship something." />}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Network activity</h3>
              <span className="text-xs text-ink-400">{net.label}</span>
            </div>
            {stats.data ? <Heatmap heat={stats.data.heat} weeks={17} /> : <div className="h-32 animate-pulse rounded-lg bg-white/[0.04]" />}
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold">Browse by category</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_LABEL).map(([id, label]) => (
                <a key={id} href={href.explore(id)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-ink-300 transition hover:border-brand-400/40 hover:text-brand-200">
                  {label}
                </a>
              ))}
            </div>
          </div>

          <a href={href.leaderboard()} className="card card-hover flex items-center gap-4 p-5">
            <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-400/20 to-orange-500/10 text-brand-300">
              <Trophy className="size-5" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold">Leaderboard</div>
              <div className="text-xs text-ink-400">Longest streaks, most loved, most backed</div>
            </div>
            <ArrowRight className="size-4 text-ink-400" />
          </a>
        </aside>
      </div>

      <section className="mt-16">
        <SectionTitle
          icon={<Flame className="size-4" />}
          title="Trending projects"
          sub="Ranked by recent releases, reactions, followers and streaks"
          action={
            <a href={href.explore()} className="text-sm font-medium text-ink-400 hover:text-ink-100">
              All projects →
            </a>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trending.data?.items.map((p) => <ProjectCard key={p.slug} p={p} />)}
          {!trending.data && trending.loading && [0, 1, 2].map((i) => <ProjectSkeleton key={i} />)}
        </div>
      </section>

      <section className="mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">Built for builders who ship</h2>
          <p className="mt-3 text-ink-400">Everything lives in one Gno realm. No backend, no indexer, no database: the chain is the source of truth.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-5">
              <div className="grid size-10 place-items-center rounded-xl bg-brand-400/10 text-brand-300">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-ink-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid items-center gap-8 lg:grid-cols-2">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Code2 className="size-3.5" /> For realm authors
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight">Ship from code</h2>
          <p className="mt-3 text-ink-300">
            Realms can register and post their own releases. A realm-owned project can only be updated by that realm's code, so its releases
            carry a <span className="font-semibold text-sky-300">Realm-verified</span> badge that no person can fake.
          </p>
        </div>
        <pre className="card overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-ink-200">
          <span className="text-ink-400">import</span> <span className="text-emerald-300">"{net.realm}"</span>
          {'\n\n'}
          <span className="text-ink-400">func</span> <span className="text-brand-300">init</span>(cur realm) {'{'}
          {'\n  '}shiplog.<span className="text-sky-300">Register</span>(cross(cur), <span className="text-emerald-300">"my-app"</span>, <span className="text-emerald-300">"My App"</span>,
          {'\n    '}
          <span className="text-emerald-300">"What it does"</span>, <span className="text-emerald-300">"https://…"</span>, <span className="text-emerald-300">"tools"</span>)
          {'\n  '}shiplog.<span className="text-sky-300">Ship</span>(cross(cur), <span className="text-emerald-300">"my-app"</span>, <span className="text-emerald-300">"v1.0.0"</span>, <span className="text-emerald-300">"launch"</span>,
          {'\n    '}
          <span className="text-emerald-300">"Deployed"</span>, <span className="text-emerald-300">"First version is live."</span>, <span className="text-emerald-300">""</span>)
          {'\n}'}
        </pre>
      </section>
    </Page>
  )
}
