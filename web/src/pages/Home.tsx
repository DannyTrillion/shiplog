import { ArrowRight, Code2, Coins, Flame, Radio, Rocket } from 'lucide-react'
import { Suspense, lazy, useMemo } from 'react'
import { LiveDot, NextChip, SectionHead, Ticker } from '../components/Decor'
import { PixelCover } from '../components/Pixel'
import { Footer, LandingNav, MobileTabs } from '../components/Shell'
import { MobileHome } from '../components/MobileHome'
import { useMobile } from '../lib/media'
import { ShipConsole } from '../components/ShipConsole'
import { BackingConsole, RealmsConsole, StreaksConsole, TrendingConsole } from '../components/LandingSections'
import { useChainHead } from '../lib/chain'
import { useApi, useApp } from '../lib/app'
import { compact, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Meta, Page as PageOf, Project, Release, Stats } from '../lib/types'

const World = lazy(() => import('../world/World'))

function Hero({ stats }: { stats?: Stats }) {
  return (
    <section data-stop="hero" className="pointer-events-none relative isolate flex min-h-[max(760px,100svh)] flex-col max-md:min-h-[100svh]">
      {/* Shade the left of the town behind the hero copy only; it scrolls away with the hero. */}
      <div className="absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 bg-[linear-gradient(90deg,rgb(0_0_0/0.8)_0%,rgb(0_0_0/0.38)_30%,transparent_52%)] [mask-image:linear-gradient(to_bottom,black_75%,transparent)] max-lg:bg-[linear-gradient(180deg,rgb(0_0_0/0.55),rgb(0_0_0/0.15)_40%,rgb(0_0_0/0.55))]" />

      <div className="pointer-events-none relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pt-32 pb-10 max-md:pt-28 max-md:pb-6 sm:px-6">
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
          <h1 className="display animate-fade-up mt-6 text-[clamp(2.6rem,5.4vw,4.9rem)] whitespace-nowrap max-sm:text-[2.3rem] drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)]" style={{ animationDelay: '60ms' }}>
            Ship in public.
            <br />
            <span className="hl">Proven on‑chain.</span>
          </h1>
          <p className="animate-fade-up mt-6 max-w-lg text-[17px] leading-relaxed text-ink-100 [text-shadow:0_1px_2px_rgb(0_0_0/0.9),0_2px_18px_rgb(0_0_0/0.9)]" style={{ animationDelay: '120ms' }}>
            Shiplog is the changelog for everything built on Gno.land. Every release is a transaction: timestamped, signed and permanent. Build a streak, share a
            roadmap, get tipped in GNOT.
          </p>
          <div className="animate-fade-up pointer-events-auto mt-8 flex flex-wrap gap-3" style={{ animationDelay: '180ms' }}>
            <a href={href.explore()} className="btn-ghost h-12 px-5 text-[15px] max-md:flex-1">
              Explore projects
            </a>
            <a href={href.new()} className="btn-primary h-12 px-5 text-[15px] max-md:flex-1">
              Launch yours <ArrowRight className="size-4" />
            </a>
          </div>
          <a
            href={href.feed()}
            className="brackets animate-fade-up pointer-events-auto mt-5 flex w-fit max-md:hidden items-center gap-3 rounded-[12px] border border-white/[0.1] bg-ink-950/70 py-2 pr-3 pl-2 backdrop-blur transition hover:border-brand-400/40"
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

      <div className="pointer-events-none relative mx-auto w-full max-w-6xl px-4 pb-10 max-md:pb-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <HeroStats stats={stats} />
          <div className="pointer-events-auto max-md:hidden">
            <NextChip n="01" kicker="Ship" title="Every release, on the record" to="#ship" icon={<Rocket className="size-5" />} />
          </div>
        </div>
      </div>
    </section>
  )
}

// The hero's instrument strip: network totals plus the live chain head.
function HeroStats({ stats }: { stats?: Stats }) {
  const { net } = useApp()
  const mobile = useMobile()
  const head = useChainHead(net)
  return (
    <div className="pointer-events-auto relative grid grid-cols-4 gap-px overflow-hidden rounded-[14px] border border-white/[0.09] bg-white/[0.07] backdrop-blur max-md:w-full sm:grid-cols-5">
      <div className="pointer-events-none absolute inset-x-6 top-0 z-10 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent" />
      {[
        [stats ? compact(stats.projects) : '—', 'Projects'],
        [stats ? compact(stats.releases) : '—', 'Releases'],
        [stats ? compact(stats.builders) : '—', 'Builders'],
        [stats ? gnot(stats.tips) : '—', mobile ? 'Tipped' : 'GNOT tipped'],
      ].map(([v, l]) => (
        <div key={l} className="min-w-0 bg-ink-950/80 px-4 py-3 max-sm:px-3 max-sm:py-2.5">
          <div className="display-sm text-2xl tabular-nums max-sm:text-xl">{v}</div>
          <div className="mt-0.5 truncate font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase max-sm:tracking-[0.08em]">{l}</div>
        </div>
      ))}
      <div className="col-span-4 flex items-center justify-between bg-ink-950/80 px-4 py-3 max-sm:py-2.5 sm:col-span-1 sm:block">
        <div className="flex items-center gap-2">
          <LiveDot />
          <span className="font-mono text-[15px] text-brand-200 tabular-nums">{head ? `#${head.height.toLocaleString('en-US')}` : '…'}</span>
        </div>
        <div className="mt-1.5 font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{net.chainId} · block</div>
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
  const mobile = useMobile()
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

        {mobile ? (
          <div className="pointer-events-auto relative mx-auto max-w-6xl px-4">
            {/* Darken the town under the phone sections so text reads on it. */}
            <div className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 -z-10 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.86)_160px,rgb(0_0_0/0.93))]" />
            <MobileHome releases={releases} projects={trending.data?.items ?? []} />
          </div>
        ) : (
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <section>
              <Stop stop="ship">
                <SectionHead of="04" facts={["1 transaction", "Signed in Adena", "Permanent"]} n="01" kicker="Ship" id="ship" title="Every release," accent="on the record." body="Version, type, markdown notes and a commit link. One transaction proves who shipped what, and when. Try the composer." />
              </Stop>
              <ShipConsole />
              <div className="mt-8">
                <NextChip n="02" kicker="Streaks" title="Ship weekly. Keep the flame." to="#streaks" icon={<Flame className="size-5" />} />
              </div>
            </section>

            <section>
              <Stop stop="streaks">
                <SectionHead of="04" facts={["Weeks start Monday UTC", "9 achievements", "Computed on-chain"]} n="02" kicker="Streaks" id="streaks" title="Ship weekly." accent="Keep the flame." body="Every week with a release grows your streak. Miss one and it resets. Achievements unlock as your record grows: all computed on-chain." />
              </Stop>
              <StreaksConsole stats={stats.data} top={top.slice(0, 4)} meta={meta.data} />
              <div className="mt-8">
                <NextChip n="03" kicker="Backing" title="Loved in public. Paid on-chain." to="#backing" icon={<Coins className="size-5" />} />
              </div>
            </section>

            <section>
              <Stop stop="backing">
                <SectionHead of="04" facts={["0% fee", "Never held by Shiplog", "Same transaction"]} n="03" kicker="Backing" id="backing" title="Loved in public." accent="Paid on-chain." body="Fans react to releases and tip in GNOT. The tip passes through the realm to the builder in the same transaction: Shiplog never holds a coin." />
              </Stop>
              <BackingConsole release={loved} releases={releases} />
              <div className="mt-8">
                <NextChip n="04" kicker="Realms" title="Realms ship themselves" to="#realms" icon={<Code2 className="size-5" />} />
              </div>
            </section>

            <section>
              <Stop stop="realms">
                <SectionHead of="04" facts={["Register from init()", "Code-only posting", "Badge can't be faked"]} n="04" kicker="Realms" id="realms" title="Realms" accent="ship themselves." body="A realm can register itself and post its own releases from init(). Only its code can post, so its log is verified by construction." />
              </Stop>
              <RealmsConsole releases={releases} />
            </section>

            <div data-stop="end" className="space-y-6 pt-[40svh]">
              <TrendingConsole projects={trending.data?.items ?? []} />

              <Closing projects={trending.data?.items ?? []} />
            </div>
          </div>
        )}
        <div className="pointer-events-auto mt-24 bg-ink-950/85 backdrop-blur-xl max-md:mt-10 pb-tabbar">
          <Footer />
        </div>
        <div className="pointer-events-auto">
          <MobileTabs active="home" />
        </div>
      </div>
    </div>
  )
}

// Stop: the open stretch above a section where the camera arrives at its part
// of the harbor. The section's heading sits at the bottom, over the world.
function Stop({ stop, children }: { stop: string; children: React.ReactNode }) {
  return (
    <div data-stop={stop} className="relative isolate mb-14 flex min-h-[88svh] flex-col justify-end [&_.eyebrow]:text-ink-100 [&_p]:text-[16.5px] [&_p]:text-ink-100">
      {/* An even wash, edge to edge: clear at the top so the town shows, dark
          behind the heading, then fading out under the section so there is no
          hard line where the content starts. */}
      <div className="pointer-events-none absolute top-0 -bottom-56 left-1/2 -z-10 w-screen -translate-x-1/2 bg-[linear-gradient(180deg,transparent_0%,rgb(0_0_0/0.3)_30%,rgb(0_0_0/0.82)_55%,rgb(0_0_0/0.82)_72%,rgb(0_0_0/0.45)_86%,transparent_100%)]" />
      {children}
    </div>
  )
}

function totalReactions(r: Release) {
  return Object.values(r.reactions).reduce((a, b) => a + b, 0)
}
