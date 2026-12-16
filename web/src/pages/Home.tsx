import { ArrowRight, BadgeCheck, CalendarDays, Code2, Coins, Eye, Flame, PenLine, Radio, Rocket, ShieldCheck, Sparkles, Trophy, Wallet } from 'lucide-react'
import { Suspense, lazy, useMemo, useState } from 'react'
import { NextChip, SectionHead, Segments, Ticker } from '../components/Decor'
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
        <div className="relative isolate max-w-3xl">
          {/* A soft dark glow behind the copy, so it reads over the lit town. */}
          <div className="absolute -inset-x-24 -inset-y-16 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.78),rgb(0_0_0/0.5)_60%,transparent)] blur-2xl max-sm:-inset-x-8" />
          <a href={href.feed()} className="animate-fade-up pointer-events-auto inline-flex items-center gap-2 rounded-[12px] border border-brand-400/25 bg-ink-950/60 py-1.5 pr-3 pl-2 font-mono text-[11px] tracking-[0.12em] text-brand-200 uppercase backdrop-blur">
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
          <p className="animate-fade-up mt-6 max-w-lg text-[17px] leading-relaxed text-ink-100 [text-shadow:0_1px_2px_rgb(0_0_0/0.9),0_2px_18px_rgb(0_0_0/0.9)]" style={{ animationDelay: '120ms' }}>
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
            className="brackets animate-fade-up pointer-events-auto mt-5 flex w-fit items-center gap-3 rounded-[12px] border border-white/[0.1] bg-ink-950/70 py-2 pr-3 pl-2 backdrop-blur transition hover:border-brand-400/40"
            style={{ animationDelay: '240ms' }}
          >
            <span className="grid size-10 place-items-center rounded-[12px] bg-ink-850 text-brand-400 ring-1 ring-white/10">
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
          <div className="pointer-events-auto grid grid-cols-4 gap-px overflow-hidden rounded-[12px] border border-white/[0.08] bg-white/[0.06] backdrop-blur">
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

// Bento pieces: a stage holds rounded wells; each well opens with an icon,
// a title and one line on what it shows.
function WellHead({ icon, title, sub, right }: { icon: React.ReactNode; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/20 [&_svg]:size-[19px]">{icon}</span>
        <div>
          <div className="display-sm text-[17px] leading-tight">{title}</div>
          {sub && <div className="mt-1 text-[13.5px] leading-snug text-ink-400">{sub}</div>}
        </div>
      </div>
      {right}
    </div>
  )
}

function Tile({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0 rounded-[12px] border border-white/[0.06] bg-ink-950/60 px-3.5 py-3">
      <div className="font-mono text-[10px] tracking-[0.16em] text-ink-400 uppercase">{k}</div>
      <div className="mt-1 truncate font-mono text-[12.5px] text-ink-100">{v}</div>
    </div>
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
    <div className="stage grid gap-2.5 p-2.5 lg:grid-cols-[1fr_1.05fr]">
      <div className="well">
        <WellHead icon={<PenLine />} title="Compose a release" sub="Edit anything. The preview updates as you type." />
        <div className="mt-8 grid grid-cols-[130px_1fr] gap-3">
          <label>
            <span className="label">Version</span>
            <input className="input font-mono" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={24} />
          </label>
          <label>
            <span className="label">Title</span>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
          </label>
        </div>
        <div className="mt-5">
          <span className="label">Type</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(KIND_STYLE).map(([id, k]) => (
              <button
                key={id}
                onClick={() => setKind(id)}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition ${kind === id ? 'border-brand-400/60 bg-brand-400/12 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/25 hover:text-ink-100'}`}
              >
                {k.emoji} {k.label}
              </button>
            ))}
          </div>
        </div>
        <label className="mt-5 block">
          <span className="label">Notes · markdown</span>
          <textarea className="input min-h-[140px] font-mono text-[13px] leading-relaxed" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
          <span className="font-mono text-[11.5px] text-ink-400">≈ 0.05 GNOT in gas</span>
          <a href={href.new()} className="btn-primary">
            Ship for real <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
      <div className="well flex flex-col">
        <WellHead icon={<Eye />} title="On-chain preview" sub="What everyone sees once it's signed." />
        <div className="card mt-8 bg-ink-950/70 p-6">
          <div className="flex items-start gap-3.5">
            <PixelAvatar seed="your-project" size={46} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">Your project</span>
                <span className="rounded-[6px] bg-ink-900 px-1.5 py-0.5 font-mono text-xs ring-1 ring-white/10">{version || 'v?'}</span>
                <KindBadge kind={kind} />
                <span className="text-xs text-ink-400">· just now</span>
              </div>
              <div className="display-sm mt-2 text-[20px]">{title || 'Untitled release'}</div>
            </div>
          </div>
          <div className="mt-4 sm:pl-[60px]">
            <Markdown source={notes} />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10.5px] tracking-[0.16em] text-ink-400 uppercase">Recorded with it</span>
          {['Block height', 'Timestamp', 'Signer', 'Commit link'].map((t) => (
            <span key={t} className="rounded-full border border-white/[0.08] bg-ink-950/60 px-2.5 py-1 text-[12px] text-ink-200">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-3 gap-2 pt-6">
          <Tile k="realm" v={net.realm.replace(/^gno\.land\/r\//, '…/')} />
          <Tile k="func" v="Ship" />
          <Tile k="signer" v="your wallet" />
        </div>
      </div>
    </div>
  )
}

// 02 — Streaks: global heatmap, the achievements to unlock and the top streaks.
function Streaks({ stats, top, meta }: { stats?: Stats; top: Project[]; meta?: Meta }) {
  return (
    <div className="stage grid gap-2.5 p-2.5 lg:grid-cols-[1.3fr_1fr]">
      <div className="grid gap-2.5">
        <div className="well">
          <WellHead icon={<CalendarDays />} title="Releases per day" sub="Every project on Shiplog, the last 20 weeks." />
          <div className="mt-7 overflow-x-auto">{stats ? <Heatmap heat={stats.heat} weeks={20} cell={13} /> : <div className="h-36 animate-pulse rounded-[12px] bg-white/[0.04]" />}</div>
        </div>
        {meta && (
          <div className="well">
            <WellHead icon={<Trophy />} title="Achievements to unlock" sub="Earned on-chain as your record grows." />
            <div className="mt-7 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {meta.achievements.slice(0, 10).map((a) => (
                <div key={a.id} className="rounded-[14px] border border-white/[0.06] bg-ink-950/60 px-2 py-3.5 text-center transition hover:border-brand-400/30" title={a.desc}>
                  <div className="text-[26px] leading-none">{a.emoji}</div>
                  <div className="mt-2 truncate text-[11.5px] font-semibold text-ink-200">{a.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="well flex flex-col">
        <WellHead icon={<Flame />} title="Longest streaks" sub="Weeks in a row with at least one release." />
        <div className="mt-7 space-y-2.5">
          {top.map((p, i) => (
            <a key={p.slug} href={href.project(p.slug)} className="group flex items-center gap-3.5 rounded-[14px] border border-white/[0.06] bg-ink-950/60 p-3.5 transition hover:border-brand-400/35">
              <span className={`display-sm grid size-8 shrink-0 place-items-center rounded-[10px] text-[15px] ${i === 0 ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.06] text-ink-300'}`}>{i + 1}</span>
              <PixelAvatar seed={p.slug} size={42} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold group-hover:text-brand-200">{p.name}</div>
                <div className="mt-2">
                  <Segments value={Math.min(p.streak, 12)} />
                </div>
              </div>
              <div className="pl-1 text-right">
                <div className="display-sm text-[22px] leading-none text-brand-400">{p.streak}w</div>
                <div className="mt-1 font-mono text-[9.5px] tracking-[0.14em] text-ink-400 uppercase">streak</div>
              </div>
            </a>
          ))}
          {!top.length && <div className="rounded-[14px] border border-dashed border-white/10 p-6 text-center text-sm text-ink-400">No streaks yet. Be the first.</div>}
        </div>
        <div className="mt-auto pt-6">
          <a href={href.leaderboard()} className="btn-ghost w-full">
            Full leaderboard <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
    </div>
  )
}

// 03 — Backing: react for real on a real release, and see where a tip goes.
function Backing({ release }: { release?: Release }) {
  return (
    <div className="stage grid gap-2.5 p-2.5 lg:grid-cols-2">
      <div className="well flex flex-col">
        <WellHead icon={<Sparkles />} title="Try it on a live release" sub="Reactions are signed with Adena and land in seconds." />
        {release ? (
          <div className="card mt-8 bg-ink-950/70 p-6">
            <div className="flex items-center gap-3.5">
              <PixelAvatar seed={release.slug} size={46} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm">
                  <a href={href.project(release.slug)} className="font-semibold hover:text-brand-300">
                    {release.projectName}
                  </a>
                  <span className="font-mono text-xs text-ink-400">{release.version}</span>
                </div>
                <a href={href.release(release.slug, release.n)} className="display-sm mt-1 block truncate text-lg hover:text-brand-300">
                  {release.title}
                </a>
              </div>
            </div>
            <div className="mt-5 border-t border-white/[0.06] pt-5">
              <ReactionBar r={release} />
            </div>
          </div>
        ) : (
          <div className="mt-8 h-44 animate-pulse rounded-[14px] bg-white/[0.04]" />
        )}
        {release && (
          <div className="mt-auto grid grid-cols-3 gap-2 pt-6">
            <Tile k="reactions" v={String(totalReactions(release))} />
            <Tile k="tipped" v={`${gnot(release.tips)} GNOT`} />
            <Tile k="release" v={`#${release.n} · ${ago(release.at)}`} />
          </div>
        )}
      </div>
      <div className="well">
        <WellHead icon={<Coins />} title="Where a tip goes" sub="One transaction, straight to the builder." />
        <div className="relative mt-9 flex items-center justify-between">
          <div className="absolute inset-x-12 top-[27px] h-px bg-[repeating-linear-gradient(90deg,rgb(27_225_255/0.6)_0_6px,transparent_6px_12px)]" />
          <div className="absolute top-[23px] left-10 size-2.5 rounded-full bg-brand-400 shadow-[0_0_12px_#1be1ff] [animation:tipflow_2.6s_ease-in-out_infinite]" />
          {[
            { icon: Wallet, t: 'Your wallet', s: 'sends 5 GNOT' },
            { icon: ShieldCheck, t: 'Shiplog realm', s: 'keeps 0' },
            { icon: Coins, t: 'The builder', s: 'receives 5 GNOT' },
          ].map((n) => (
            <div key={n.t} className="relative z-10 flex w-28 flex-col items-center text-center">
              <span className="grid size-[54px] place-items-center rounded-[16px] border border-white/10 bg-ink-900 text-brand-400">
                <n.icon className="size-5" />
              </span>
              <span className="mt-3 text-sm font-semibold">{n.t}</span>
              <span className="font-mono text-[11px] text-ink-400">{n.s}</span>
            </div>
          ))}
        </div>
        <ul className="mt-9 grid gap-2">
          {[
            'One transaction: the realm forwards your GNOT straight to the owner.',
            'Tip a single release or the whole project.',
            'Tips count toward the Backed and Patron achievements.',
          ].map((t) => (
            <li key={t} className="flex gap-3 rounded-[12px] border border-white/[0.05] bg-ink-950/50 px-4 py-3 text-[14px] leading-snug text-ink-200">
              <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-brand-400" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// 04 — A realm that ships itself from init().
function FromCode() {
  const { net } = useApp()
  return (
    <div className="stage grid gap-2.5 p-2.5 lg:grid-cols-[1.25fr_1fr]">
      <div className="well flex flex-col overflow-hidden p-0 sm:p-0">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-6 py-4">
          <span className="size-3 rounded-full bg-white/15" />
          <span className="size-3 rounded-full bg-white/15" />
          <span className="size-3 rounded-full bg-brand-400" />
          <span className="ml-3 font-mono text-xs text-ink-400">my_app.gno</span>
        </div>
        <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-[1.8] text-ink-200 sm:p-8">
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
        <div className="mt-auto flex items-center gap-3 border-t border-white/[0.06] bg-ink-950/40 px-6 py-4 font-mono text-[12px] sm:px-8">
          <span className="text-brand-400">$</span>
          <span className="truncate text-ink-300">gnokey maketx addpkg -pkgpath gno.land/r/you/my_app …</span>
          <span className="ml-auto shrink-0 rounded-full bg-brand-400/10 px-2.5 py-0.5 text-[11px] text-brand-300 ring-1 ring-brand-400/25">ships on deploy</span>
        </div>
      </div>
      <div className="well flex flex-col">
        <WellHead icon={<BadgeCheck />} title="Verified by construction" sub="What the realm's own release looks like." />
        <div className="card mt-8 bg-ink-950/70 p-6">
          <div className="flex items-center gap-2">
            <span className="pill bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30">
              <ShieldCheck className="size-3" /> Realm-verified
            </span>
            <span className="font-mono text-xs text-ink-400">v1.0.0</span>
          </div>
          <div className="display-sm mt-3 text-lg">Deployed</div>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-300">Posted by the realm's own code. No person can post to a realm-owned project, so the badge can't be faked.</p>
        </div>
        <ul className="mt-auto grid gap-2 pt-6">
          {['Register and Ship from init()', 'Only the realm can post', 'Tips are refused: no owner to pay'].map((t) => (
            <li key={t} className="flex items-center gap-3 rounded-[12px] border border-white/[0.05] bg-ink-950/50 px-4 py-3 text-[14px] text-ink-200">
              <Code2 className="size-4 shrink-0 text-brand-400" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Closing({ projects }: { projects: Project[] }) {
  const tiles = projects.slice(0, 8)
  return (
    <section className="stage grid gap-2.5 p-2.5 lg:grid-cols-[1fr_1fr]">
      <div className="well p-8 sm:p-12">
        <div className="eyebrow">Builders</div>
        <h2 className="display mt-7 text-[clamp(2.2rem,4.6vw,3.4rem)]">
          Bring your project.
          <br />
          <span className="hl">We keep the log.</span>
        </h2>
        <p className="mt-6 max-w-md text-[16px] leading-relaxed text-ink-200">One transaction to register, one per release. Your changelog, roadmap and reputation live on Gno.land for good.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href={href.explore()} className="btn-ghost h-12 px-5">
            Explore projects
          </a>
          <a href={href.new()} className="btn-primary h-12 px-5">
            Launch <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
      <div className="well relative hidden min-h-[380px] overflow-hidden p-0 sm:p-0 lg:block">
        <div className="absolute inset-0 grid -rotate-[4deg] scale-110 grid-cols-4 gap-3 p-6 [mask-image:linear-gradient(90deg,transparent,black_30%)]">
          {tiles.map((p, i) => (
            <a key={p.slug} href={href.project(p.slug)} className={`overflow-hidden rounded-[16px] border border-brand-400/20 transition hover:border-brand-400/60 ${i % 2 ? 'translate-y-6' : ''}`}>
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

  const top = streaks.data?.items.filter((p) => p.streak > 0) ?? []
  return (
    <div className="relative min-h-screen overflow-x-clip">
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
            <div className="pointer-events-auto rounded-[12px] border border-rose-400/20 bg-rose-950/80 px-5 py-4 text-sm text-rose-200 backdrop-blur">{stats.error}. Switch networks from the app, or check back soon.</div>
          </div>
        )}
        <div className="pointer-events-auto relative">
          <Ticker releases={releases} bleed label={`${releases.length} latest releases`} />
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

          <div data-stop="end" className="space-y-6 pt-[40svh]">
            <section className="stage p-2.5">
              <div className="flex items-center justify-between gap-4 px-4 pt-3 pb-5 sm:px-5">
                <WellHead icon={<Sparkles />} title="Trending now" sub="Most loved and most active this week." />
                <a href={href.explore()} className="btn-ghost shrink-0 max-sm:hidden">
                  All projects <ArrowRight className="size-4" />
                </a>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {(trending.data?.items ?? []).slice(0, 4).map((p) => (
                  <a key={p.slug} href={href.project(p.slug)} className="group flex items-center gap-3.5 rounded-[18px] border border-white/[0.06] bg-white/[0.025] p-4 transition hover:-translate-y-0.5 hover:border-brand-400/35">
                    <PixelAvatar seed={p.slug} size={52} />
                    <div className="min-w-0">
                      <div className="display-sm truncate text-[15px] group-hover:text-brand-300">{p.name}</div>
                      <div className="mt-0.5 truncate text-xs text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : short(p.owner)}</div>
                    </div>
                    <ArrowRight className="ml-auto size-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-400" />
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
    <div data-stop={stop} className="relative isolate flex min-h-[88svh] flex-col justify-end pb-10 [&_.eyebrow]:text-ink-100 [&_p]:text-[16.5px] [&_p]:text-ink-100">
      {/* A dark wash that rises behind the heading, edge to edge, so the copy
          reads on black while the world stays visible above it. */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 bg-[linear-gradient(0deg,rgb(0_0_0/0.94)_0%,rgb(0_0_0/0.78)_22%,rgb(0_0_0/0.35)_48%,transparent_68%)]" />
      {children}
    </div>
  )
}

function totalReactions(r: Release) {
  return Object.values(r.reactions).reduce((a, b) => a + b, 0)
}
