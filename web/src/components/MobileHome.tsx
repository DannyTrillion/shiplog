import { ArrowRight, ChevronRight, Code2, Coins, Flame, Radio, Rocket, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { KIND_STYLE, ago, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'
import { LiveDot, Segments } from './Decor'
import { PixelAvatar } from './Pixel'

// The landing page below the hero, for phones: the same four ideas as the
// desktop consoles, each said in one card, then live data and one call to act.

const STEPS: { n: string; icon: ReactNode; kicker: string; title: string; body: string; facts: string[]; cta: { label: string; to: string } }[] = [
  {
    n: '01',
    icon: <Rocket />,
    kicker: 'Ship',
    title: 'Every release, on the record',
    body: 'Post a version, a headline and notes. One signed transaction proves who shipped what, and when.',
    facts: ['1 transaction', 'Signed in Adena'],
    cta: { label: 'Launch a project', to: href.new() },
  },
  {
    n: '02',
    icon: <Flame />,
    kicker: 'Streaks',
    title: 'Ship weekly, keep the flame',
    body: 'A release every week grows your streak. Miss a week and it resets. The realm counts it, not us.',
    facts: ['Weeks start Monday UTC', '9 badges'],
    cta: { label: 'See the rankings', to: href.leaderboard() },
  },
  {
    n: '03',
    icon: <Coins />,
    kicker: 'Backing',
    title: 'Get tipped in GNOT',
    body: 'Fans react to releases and tip. The GNOT goes straight to the builder in the same transaction.',
    facts: ['0% fee', 'No custody'],
    cta: { label: 'Back a project', to: href.explore() },
  },
  {
    n: '04',
    icon: <Code2 />,
    kicker: 'Realms',
    title: 'Realms ship themselves',
    body: 'A realm can register from init() and post its own releases. Only its code can post, so the badge is real.',
    facts: ['Code-only posting', 'Verified badge'],
    cta: { label: 'Browse realms', to: href.explore() },
  },
]

function Head({ icon, title, to, action }: { icon: ReactNode; title: string; to?: string; action?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="flex items-center gap-2.5 display-sm text-[17px]">
        <span className="grid size-8 place-items-center rounded-[10px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/25 [&_svg]:size-4">{icon}</span>
        {title}
      </h2>
      {to && (
        <a href={to} className="flex items-center gap-0.5 text-[13px] font-semibold text-brand-300">
          {action} <ChevronRight className="size-4" />
        </a>
      )}
    </div>
  )
}

export function MobileHome({ releases, projects }: { releases: Release[]; projects: Project[] }) {
  return (
    <div className="space-y-9 pt-8">
      <section>
        <div className="mb-4 px-1">
          <div className="eyebrow">How it works</div>
          <h2 className="display mt-3 text-[30px] leading-[1.02]">
            Four ideas. <span className="hl">All on‑chain.</span>
          </h2>
        </div>
        <div className="space-y-2.5">
          {STEPS.map((s) => (
            <article key={s.n} className="relative overflow-hidden rounded-[18px] border border-white/[0.08] bg-ink-950/85 p-4 backdrop-blur-xl">
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/40 to-transparent" />
              <div className="flex items-start gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-brand-400/10 text-brand-400 ring-1 ring-brand-400/25 [&_svg]:size-5">{s.icon}</span>
                <div className="min-w-0">
                  <div className="font-mono text-[10.5px] tracking-[0.2em] text-brand-400 uppercase">
                    {s.n} · {s.kicker}
                  </div>
                  <h3 className="display-sm mt-1 text-[17px] leading-snug">{s.title}</h3>
                </div>
              </div>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-200">{s.body}</p>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {s.facts.map((f) => (
                    <span key={f} className="rounded-[8px] border border-white/[0.07] bg-white/[0.03] px-2 py-1 font-mono text-[10.5px] text-ink-300">
                      {f}
                    </span>
                  ))}
                </div>
                <a href={s.cta.to} aria-label={s.cta.label} className="grid size-9 shrink-0 place-items-center rounded-[11px] border border-white/10 text-brand-300 active:scale-95">
                  <ArrowRight className="size-4" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {releases.length > 0 && (
        <section>
          <Head icon={<Radio />} title="Shipping now" to={href.feed()} action="Feed" />
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[18px] border border-white/[0.08] bg-ink-950/85 backdrop-blur-xl">
            {releases.slice(0, 5).map((r) => (
              <a key={`${r.slug}/${r.n}`} href={href.release(r.slug, r.n)} className="flex items-center gap-3 px-3.5 py-3 active:bg-white/[0.04]">
                <PixelAvatar seed={r.slug} size={40} rounded="rounded-[11px]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-semibold text-ink-100">{r.projectName}</span>
                    <span className="shrink-0 font-mono text-[11px] text-brand-300">{r.version}</span>
                  </div>
                  <div className="truncate text-[13px] text-ink-300">{r.title}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[11.5px] text-ink-400">{ago(r.at)}</div>
                  <div className="mt-0.5 text-[11px] text-ink-400">{KIND_STYLE[r.kind]?.emoji}</div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section>
          <Head icon={<TrendingUp />} title="Trending" to={href.explore()} action="All" />
          <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1">
            {projects.slice(0, 6).map((p, i) => (
              <a key={p.slug} href={href.project(p.slug)} className="w-[72%] max-w-[280px] shrink-0 snap-start rounded-[18px] border border-white/[0.08] bg-ink-950/85 p-4 backdrop-blur-xl active:scale-[0.99]">
                <div className="flex items-center justify-between">
                  <PixelAvatar seed={p.slug} size={44} />
                  <span className="font-mono text-[11px] text-ink-400">#{i + 1}</span>
                </div>
                <div className="display-sm mt-3 truncate text-[16px]">{p.name}</div>
                <div className="mt-0.5 line-clamp-2 min-h-[2.6em] text-[13px] leading-snug text-ink-300">{p.tagline || 'No tagline yet.'}</div>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1">
                    <Segments value={Math.min(p.streak, 12)} />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink-300">{p.streak}w</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-ink-400">
                  <span>{p.latest?.version ?? 'unreleased'}</span>
                  <span className={p.tips ? 'text-emerald-300' : ''}>{p.tips ? `${gnot(p.tips)} GNOT` : `${p.releases} rel.`}</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="relative overflow-hidden rounded-[20px] border border-brand-400/25 bg-ink-950/90 p-6 backdrop-blur-xl">
        <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-[radial-gradient(closest-side,rgb(27_225_255/0.14),transparent)]" />
        <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.2em] text-ink-300 uppercase">
          <LiveDot /> Builders
        </div>
        <h2 className="display mt-4 text-[30px] leading-[1.02]">
          Bring your project. <span className="hl">We keep the log.</span>
        </h2>
        <p className="mt-3 text-[14.5px] leading-relaxed text-ink-200">One transaction to register, one per release. It lives on Gno.land for good.</p>
        <a href={href.new()} className="btn-primary mt-5 h-12 w-full text-[15px]">
          Launch your project <ArrowRight className="size-4" />
        </a>
      </section>
    </div>
  )
}
