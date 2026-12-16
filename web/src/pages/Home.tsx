import { ArrowRight, Code2, Coins, Flame, Radio, Rocket, ShieldCheck, Sparkles, Wallet } from 'lucide-react'
import { Suspense, lazy, useMemo, useState } from 'react'
import { NextChip, SectionHead, Segments, Tape } from '../components/Decor'
import { Heatmap } from '../components/Heatmap'
import { PixelAvatar, PixelCover } from '../components/Pixel'
import { ReactionBar } from '../components/Release'
import { Footer, LandingNav } from '../components/Shell'
import { KindBadge } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { KIND_STYLE, ago, compact, gnot, short } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { href } from '../lib/router'
import type { Meta, Page as PageOf, Project, Release, Stats } from '../lib/types'

const World = lazy(() => import('../world/World'))

function Hero({ stats }: { stats?: Stats }) {
  return (
    <section data-stop="hero" className="pointer-events-none relative flex min-h-[max(760px,100svh)] flex-col">

      <div className="pointer-events-none relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pt-32 pb-10 sm:px-6">
        <div className="max-w-3xl">
          <a href={href.feed()} className="animate-fade-up pointer-events-auto inline-flex items-center gap-2 rounded-[4px] border border-brand-400/25 bg-ink-950/60 py-1.5 pr-3 pl-2 font-mono text-[11px] tracking-[0.12em] text-brand-200 uppercase backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-[2px] bg-brand-400/70" />
              <span className="relative size-2 rounded-[2px] bg-brand-400" />
            </span>
            {stats ? `${stats.releasesThisWeek} shipped this week` : 'Live on Gno.land'}
          </a>
          <h1 className="display animate-fade-up mt-6 text-[clamp(2.6rem,5.4vw,4.9rem)] whitespace-nowrap max-sm:whitespace-normal drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]" style={{ animationDelay: '60ms' }}>
            Ship in public.
            <br />
            <span className="hl">Proven on-chain.</span>
          </h1>
          <p className="animate-fade-up mt-6 max-w-lg text-[17px] leading-relaxed text-ink-200" style={{ animationDelay: '120ms' }}>
            Shiplog is the changelog for everything built on Gno.land. Every release is a transaction: timestamped, signed and permanent. Build a streak, share a
            roadmap, get tipped in GNOT.
          </p>
          <div className="animate-fade-up pointer-events-auto mt-8 flex flex-wrap gap-3" style={{ animationDelay: '180ms' }}>
            <a href={href.explore()} className="btn-ghost h-12 px-5 text-[15px]">
              Explore projects
            </a>
            <a href={href.new()} className="btn-primary h-12 px-5 text-[15px]">
              Launch yours <ArrowRight className="size-4" />
            </a>
          </div>
          <a
            href={href.feed()}
            className="brackets animate-fade-up pointer-events-auto mt-5 flex w-fit items-center gap-3 rounded-[4px] border border-white/[0.1] bg-ink-950/70 py-2 pr-3 pl-2 backdrop-blur transition hover:border-brand-400/40"
            style={{ animationDelay: '240ms' }}
          >
            <span className="grid size-10 place-items-center rounded-[4px] bg-ink-850 text-brand-400 ring-1 ring-white/10">
              <Radio className="size-5" />
            </span>
            <span className="display-sm text-[16px]">Live feed</span>
            <span className="ml-2 flex gap-1">
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className={`size-2.5 rounded-[2px] ${i < Math.min(6, stats?.releasesThisWeek ?? 0) ? 'bg-brand-400' : 'border border-brand-400/40'}`} />
              ))}
            </span>
            <ArrowRight className="ml-1 size-4 text-brand-400" />
          </a>
        </div>
      </div>

      <div className="pointer-events-none relative mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="pointer-events-auto grid grid-cols-4 gap-px overflow-hidden rounded-[4px] border border-white/[0.08] bg-white/[0.06] backdrop-blur">
            {[
              [stats ? compact(stats.projects) : '—', 'Projects'],
              [stats ? compact(stats.releases) : '—', 'Releases'],
              [stats ? compact(stats.builders) : '—', 'Builders'],
              [stats ? gnot(stats.tips) : '—', 'GNOT tipped'],
            ].map(([v, l]) => (
              <div key={l} className="bg-ink-950/75 px-4 py-3">
                <div className="display-sm text-2xl tabular-nums">{v}</div>
                <div className="mt-0.5 font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{l}</div>
              </div>
            ))}
          </div>
          <div className="pointer-events-auto">
            <NextChip n="01" kicker="Ship" title="Every release, on the record" to="#ship" icon={<Rocket className="size-5" />} />
          </div>
        </div>
      </div>
    </section>
  )
}

// 01 — A live release composer. Typing updates the preview; shipping is one transaction.
function Composer() {
  const [version, setVersion] = useState('v1.4.0')
  const [kind, setKind] = useState('feature')
  const [title, setTitle] = useState('Limit orders are here')
  const [notes, setNotes] = useState('- Place **limit orders** on any pair\n- Orders match on-chain, every block\n- Fixed rounding on tiny fills')
  const { net } = useApp()
  return (
    <div className="stage dots grid lg:grid-cols-[1fr_1.05fr]">
      <div className="border-b border-white/[0.06] p-6 sm:p-8 lg:border-r lg:border-b-0">
        <div className="label">Compose</div>
        <div className="mt-3 grid grid-cols-[120px_1fr] gap-3">
          <input className="input font-mono" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={24} aria-label="Version" />
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} aria-label="Title" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(KIND_STYLE).map(([id, k]) => (
            <button
              key={id}
              onClick={() => setKind(id)}
              className={`rounded-[4px] border px-2.5 py-1.5 text-xs font-semibold transition ${kind === id ? 'border-brand-400/60 bg-brand-400/12 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/20'}`}
            >
              {k.emoji} {k.label}
            </button>
          ))}
        </div>
        <textarea className="input mt-3 min-h-[140px] font-mono text-[13px] leading-relaxed" value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Notes" />
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] text-ink-400">≈ 0.05 GNOT in gas</span>
          <a href={href.new()} className="btn-primary">
            Ship for real <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
      <div className="relative p-6 sm:p-8">
        <div className="label">On-chain preview</div>
        <div className="card mt-3 p-5">
          <div className="flex items-start gap-3">
            <PixelAvatar seed="your-project" size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">Your project</span>
                <span className="rounded-[3px] bg-ink-950 px-1.5 py-0.5 font-mono text-xs ring-1 ring-white/10">{version || 'v?'}</span>
                <KindBadge kind={kind} />
                <span className="text-xs text-ink-400">· just now</span>
              </div>
              <div className="display-sm mt-1.5 text-[19px]">{title || 'Untitled release'}</div>
            </div>
          </div>
          <div className="mt-3 sm:pl-[56px]">
            <Markdown source={notes} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-[4px] border border-white/[0.07] bg-white/[0.06] font-mono text-[11px]">
          {[
            ['realm', net.realm.replace(/^gno\.land\/r\//, '…/').slice(0, 22)],
            ['func', 'Ship'],
            ['signer', 'your wallet'],
          ].map(([k, v]) => (
            <div key={k} className="bg-ink-900 px-3 py-2.5">
              <div className="text-ink-400 uppercase">{k}</div>
              <div className="mt-0.5 truncate text-ink-100">{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// 02 — Streaks: global heatmap, the top streaks and the achievements to unlock.
function Streaks({ stats, top, meta }: { stats?: Stats; top: Project[]; meta?: Meta }) {
  return (
    <div className="stage grid lg:grid-cols-[1.25fr_1fr]">
      <div className="dots border-b border-white/[0.06] p-6 sm:p-8 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between">
          <div className="label mb-0">Releases per day · all of Shiplog</div>
          <span className="font-mono text-[11px] text-ink-400">20 weeks</span>
        </div>
        <div className="mt-5">{stats ? <Heatmap heat={stats.heat} weeks={20} cell={13} /> : <div className="h-36 animate-pulse rounded bg-white/[0.04]" />}</div>
        {meta && (
          <div className="mt-8">
            <div className="label">Achievements to unlock</div>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-5">
              {meta.achievements.slice(0, 10).map((a) => (
                <div key={a.id} className="rounded-[4px] border border-white/[0.07] bg-ink-950/70 px-2 py-3 text-center" title={a.desc}>
                  <div className="text-2xl">{a.emoji}</div>
                  <div className="mt-1 truncate text-[11px] font-semibold text-ink-200">{a.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="p-6 sm:p-8">
        <div className="label">Longest streaks right now</div>
        <div className="mt-3 space-y-2.5">
          {top.map((p, i) => (
            <a key={p.slug} href={href.project(p.slug)} className="flex items-center gap-3 rounded-[4px] border border-white/[0.07] bg-ink-850 p-3 transition hover:border-brand-400/30">
              <span className="w-6 text-center text-lg">{['🥇', '🥈', '🥉', '4', '5'][i]}</span>
              <PixelAvatar seed={p.slug} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.name}</div>
                <div className="mt-1.5">
                  <Segments value={Math.min(p.streak, 12)} />
                </div>
              </div>
              <div className="text-right">
                <div className="display-sm text-xl text-brand-400">{p.streak}w</div>
                <div className="font-mono text-[9.5px] tracking-[0.14em] text-ink-400 uppercase">streak</div>
              </div>
            </a>
          ))}
          {!top.length && <div className="text-sm text-ink-400">No streaks yet. Be the first.</div>}
        </div>
        <a href={href.leaderboard()} className="btn-ghost mt-5 w-full">
          Full leaderboard <ArrowRight className="size-4" />
        </a>
      </div>
    </div>
  )
}

// 03 — Backing: react for real on a real release, and see where a tip goes.
function Backing({ release }: { release?: Release }) {
  return (
    <div className="stage grid lg:grid-cols-2">
      <div className="dots border-b border-white/[0.06] p-6 sm:p-8 lg:border-r lg:border-b-0">
        <div className="label">Try it on a live release</div>
        {release ? (
          <div className="card mt-3 p-5">
            <div className="flex items-center gap-3">
              <PixelAvatar seed={release.slug} size={44} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm">
                  <a href={href.project(release.slug)} className="font-semibold hover:text-brand-300">
                    {release.projectName}
                  </a>
                  <span className="font-mono text-xs text-ink-400">{release.version}</span>
                </div>
                <a href={href.release(release.slug, release.n)} className="display-sm mt-0.5 block truncate text-lg hover:text-brand-300">
                  {release.title}
                </a>
              </div>
            </div>
            <div className="mt-4">
              <ReactionBar r={release} />
            </div>
          </div>
        ) : (
          <div className="mt-3 h-40 animate-pulse rounded-[4px] bg-white/[0.04]" />
        )}
        <p className="mt-4 text-sm text-ink-400">Reactions and tips are signed with Adena and land on-chain in seconds.</p>
      </div>
      <div className="p-6 sm:p-8">
        <div className="label">Where a tip goes</div>
        <div className="relative mt-6 flex items-center justify-between">
          <div className="absolute inset-x-10 top-[26px] h-px bg-[repeating-linear-gradient(90deg,rgb(27_225_255/0.6)_0_6px,transparent_6px_12px)]" />
          <div className="absolute top-[22px] left-10 size-2.5 rounded-[2px] bg-brand-400 shadow-[0_0_12px_#1be1ff] [animation:tipflow_2.6s_ease-in-out_infinite]" />
          {[
            { icon: Wallet, t: 'Your wallet', s: 'sends 5 GNOT' },
            { icon: ShieldCheck, t: 'Shiplog realm', s: 'keeps 0' },
            { icon: Coins, t: 'The builder', s: 'receives 5 GNOT' },
          ].map((n) => (
            <div key={n.t} className="relative z-10 flex w-28 flex-col items-center text-center">
              <span className="grid size-[52px] place-items-center rounded-[4px] border border-white/10 bg-ink-850 text-brand-400">
                <n.icon className="size-5" />
              </span>
              <span className="mt-3 text-sm font-semibold">{n.t}</span>
              <span className="font-mono text-[11px] text-ink-400">{n.s}</span>
            </div>
          ))}
        </div>
        <ul className="mt-8 space-y-2.5 text-sm text-ink-300">
          {[
            'One transaction: the realm forwards your GNOT straight to the owner.',
            'Tip a single release or the whole project.',
            'Tips count toward the Backed and Patron achievements.',
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-[1px] bg-brand-400" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function FromCode() {
  const { net } = useApp()
  return (
    <div className="stage grid lg:grid-cols-[1.2fr_1fr]">
      <div className="border-b border-white/[0.06] lg:border-r lg:border-b-0">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3">
          <span className="size-2.5 rounded-[3px] bg-white/15" />
          <span className="size-2.5 rounded-[3px] bg-white/15" />
          <span className="size-2.5 rounded-[3px] bg-brand-400" />
          <span className="ml-3 font-mono text-xs text-ink-400">my_app.gno</span>
        </div>
        <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-[1.75] text-ink-200">
          <span className="text-ink-400">import</span> <span className="text-emerald-300">"{net.realm}"</span>
          {'\n\n'}
          <span className="text-ink-400">func</span> <span className="text-brand-300">init</span>(cur realm) {'{'}
          {'\n  '}shiplog.<span className="text-sky-300">Register</span>(cross(cur), <span className="text-emerald-300">"my-app"</span>, <span className="text-emerald-300">"My App"</span>,
          {'\n    '}
          <span className="text-emerald-300">"What it does"</span>, <span className="text-emerald-300">"https://…"</span>, <span className="text-emerald-300">"tools"</span>)
          {'\n  '}shiplog.<span className="text-sky-300">Ship</span>(cross(cur), <span className="text-emerald-300">"my-app"</span>, <span className="text-emerald-300">"v1.0.0"</span>,
          {'\n    '}
          <span className="text-emerald-300">"launch"</span>, <span className="text-emerald-300">"Deployed"</span>, <span className="text-emerald-300">"First version is live."</span>, <span className="text-emerald-300">""</span>)
          {'\n}'}
          <span className="animate-blink ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-brand-400" />
        </pre>
      </div>
      <div className="dots flex flex-col justify-center p-6 sm:p-8">
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="pill bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30">
              <ShieldCheck className="size-3" /> Realm-verified
            </span>
            <span className="font-mono text-xs text-ink-400">v1.0.0</span>
          </div>
          <div className="display-sm mt-3 text-lg">Deployed</div>
          <p className="mt-1 text-sm text-ink-400">Posted by the realm's own code. No person can post to a realm-owned project, so the badge can't be faked.</p>
        </div>
      </div>
    </div>
  )
}

function Closing({ projects }: { projects: Project[] }) {
  const tiles = projects.slice(0, 8)
  return (
    <section className="stage grid overflow-hidden lg:grid-cols-[1fr_1fr]">
      <div className="p-8 sm:p-12">
        <div className="eyebrow">Builders</div>
        <h2 className="display mt-6 text-[clamp(2.2rem,4.6vw,3.4rem)]">
          Bring your project.
          <br />
          <span className="hl">We keep the log.</span>
        </h2>
        <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-300">One transaction to register, one per release. Your changelog, roadmap and reputation live on Gno.land for good.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={href.explore()} className="btn-ghost h-12 px-5">
            Explore projects
          </a>
          <a href={href.new()} className="btn-primary h-12 px-5">
            Launch <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
      <div className="relative hidden min-h-[360px] lg:block">
        <div className="absolute inset-0 grid -rotate-[4deg] scale-110 grid-cols-4 gap-3 p-6 [mask-image:linear-gradient(90deg,transparent,black_30%)]">
          {tiles.map((p, i) => (
            <a key={p.slug} href={href.project(p.slug)} className={`overflow-hidden rounded-[4px] border border-brand-400/20 transition hover:border-brand-400/60 ${i % 2 ? 'translate-y-6' : ''}`}>
              <PixelCover seed={p.slug} px={110} className="aspect-square" />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Home() {
  const stats = useApi<Stats>('stats')
  const feed = useApi<PageOf<Release>>('feed', { limit: 12 })
  const trending = useApi<PageOf<Project>>('projects', { sort: 'trending', limit: 8 })
  const streaks = useApi<PageOf<Project>>('projects', { sort: 'streak', limit: 4 })
  const meta = useApi<Meta>('meta')
  const { address } = useApp()
  const viewerFeed = useApi<PageOf<Release>>('feed', { limit: 12, viewer: address ?? undefined })

  const releases = feed.data?.items ?? []
  const loved = useMemo(() => {
    const list = viewerFeed.data?.items ?? releases
    return [...list].sort((a, b) => totalReactions(b) - totalReactions(a))[0]
  }, [viewerFeed.data, releases])

  const tape = releases.flatMap((r) => {
    const items = [
      <span key="s">
        <b className="font-bold">{r.projectName}</b> shipped <b className="font-mono font-bold">{r.version}</b>
      </span>,
    ]
    if (r.tips > 0)
      items.push(
        <span key="t">
          <b className="font-bold">{gnot(r.tips)} GNOT</b> tipped to <b className="font-bold">{r.projectName}</b>
        </span>,
      )
    return items
  })

  const top = streaks.data?.items.filter((p) => p.streak > 0) ?? []
  return (
    <div className="relative min-h-screen">
      {/* One harbor behind the whole page; the camera tours it as you scroll. */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Suspense fallback={null}>
          <World projects={trending.data?.items ?? []} feed={releases} top={top} tips={stats.data?.tips ?? 0} />
        </Suspense>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.8)_0%,rgb(0_0_0/0.38)_30%,transparent_52%)] max-lg:bg-[linear-gradient(180deg,rgb(0_0_0/0.55),rgb(0_0_0/0.15)_40%,rgb(0_0_0/0.55))]" />
      </div>

      <div className="pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_textarea]:pointer-events-auto">
        <div className="pointer-events-auto">
          <LandingNav />
        </div>
        <Hero stats={stats.data} />
        {stats.error && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="pointer-events-auto rounded-[4px] border border-rose-400/20 bg-rose-950/80 px-5 py-4 text-sm text-rose-200 backdrop-blur">{stats.error}. Switch networks from the app, or check back soon.</div>
          </div>
        )}
        <div className="pointer-events-auto relative mx-auto -mt-4 max-w-6xl px-4 sm:px-6">
          <Tape items={tape} />
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <section>
            <Stop stop="ship">
              <SectionHead n="01" kicker="Ship" id="ship" title="Every release," accent="on the record." body="Version, type, markdown notes and a commit link. One transaction proves who shipped what, and when. Try the composer." />
            </Stop>
            <Composer />
            <div className="mt-8">
              <NextChip n="02" kicker="Streaks" title="Ship weekly. Keep the flame." to="#streaks" icon={<Flame className="size-5" />} />
            </div>
          </section>

          <section>
            <Stop stop="streaks">
              <SectionHead n="02" kicker="Streaks" id="streaks" title="Ship weekly." accent="Keep the flame." body="Every week with a release grows your streak. Miss one and it resets. Achievements unlock as your record grows: all computed on-chain." />
            </Stop>
            <Streaks stats={stats.data} top={top.slice(0, 4)} meta={meta.data} />
            <div className="mt-8">
              <NextChip n="03" kicker="Backing" title="Loved in public. Paid on-chain." to="#backing" icon={<Coins className="size-5" />} />
            </div>
          </section>

          <section>
            <Stop stop="backing">
              <SectionHead n="03" kicker="Backing" id="backing" title="Loved in public." accent="Paid on-chain." body="Fans react to releases and tip in GNOT. The tip passes through the realm to the builder in the same transaction: Shiplog never holds a coin." />
            </Stop>
            <Backing release={loved} />
            <div className="mt-8">
              <NextChip n="04" kicker="Realms" title="Realms ship themselves" to="#realms" icon={<Code2 className="size-5" />} />
            </div>
          </section>

          <section>
            <Stop stop="realms">
              <SectionHead n="04" kicker="Realms" id="realms" title="Realms" accent="ship themselves." body="A realm can register itself and post its own releases from init(). Only its code can post, so its log is verified by construction." />
            </Stop>
            <FromCode />
          </section>

          <div data-stop="end" className="space-y-24 pt-[40svh]">
            <section className="space-y-6">
              <div className="flex items-end justify-between">
                <div className="eyebrow">Trending now</div>
                <a href={href.explore()} className="font-mono text-xs text-ink-300 hover:text-brand-300">
                  ALL PROJECTS →
                </a>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(trending.data?.items ?? []).slice(0, 4).map((p) => (
                  <a key={p.slug} href={href.project(p.slug)} className="card card-hover group flex items-center gap-3 bg-ink-950/75 p-3 backdrop-blur-xl">
                    <PixelAvatar seed={p.slug} size={52} />
                    <div className="min-w-0">
                      <div className="display-sm truncate text-[15px] group-hover:text-brand-300">{p.name}</div>
                      <div className="truncate text-xs text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : short(p.owner)}</div>
                    </div>
                    <Sparkles className="ml-auto size-4 shrink-0 text-brand-400/60" />
                  </a>
                ))}
              </div>
            </section>

            <Closing projects={trending.data?.items ?? []} />
          </div>
        </div>
        <div className="pointer-events-auto mt-24 bg-ink-950/85 backdrop-blur-xl">
          <Footer />
        </div>
      </div>
    </div>
  )
}

// Stop: the open stretch above a section where the camera arrives at its part
// of the harbor. The section's heading sits at the bottom, over the world.
function Stop({ stop, children }: { stop: string; children: React.ReactNode }) {
  return (
    <div data-stop={stop} className="flex min-h-[88svh] flex-col justify-end pb-10 [&_.eyebrow]:drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] [&_h2]:drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] [&_p]:text-ink-200 [&_p]:drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
      {children}
    </div>
  )
}

function totalReactions(r: Release) {
  return Object.values(r.reactions).reduce((a, b) => a + b, 0)
}
