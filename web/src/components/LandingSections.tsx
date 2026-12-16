import { ArrowRight, BadgeCheck, CalendarDays, Code2, Coins, FileCode2, Flame, Heart, Package, Rocket, ShieldCheck, Sparkles, Trophy, Wallet } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useApp } from '../lib/app'
import { useNow } from '../lib/chain'
import { GAS_FEE } from '../lib/config'
import { ago, compact, gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Meta, Project, Release, Stats } from '../lib/types'
import { ConsoleBar, PaneHead, Readout, StageGlow, StatusChip } from './Console'
import { Segments } from './Decor'
import { Heatmap } from './Heatmap'
import { PixelAvatar } from './Pixel'
import { ReactionBar } from './Release'

const DAY = 86_400_000

// The realm's week: Monday 00:00 UTC to the next Monday (unix day 4 was a Monday).
function weekInfo(now: number) {
  const day = Math.floor(now / DAY)
  const week = Math.floor((day - 4) / 7)
  const start = (week * 7 + 4) * DAY
  return { week, start, end: start + 7 * DAY }
}

function countdown(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m % 60).padStart(2, '0')}m`
}

const short = (ms: number) => new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

// ---------------------------------------------------------------------------
// 02 — Streaks

const BADGE_TAG: Record<string, string> = {
  early: 'Joined',
  'first-ship': 'Releases',
  regular: 'Releases',
  machine: 'Releases',
  'on-a-roll': 'Streak',
  unstoppable: 'Streak',
  'crowd-favorite': 'Community',
  backed: 'Community',
  patron: 'Community',
}

// The realm's streak rule: count back from this week, or from last week if
// this one has no release yet, while weeks keep a release.
function streakOf(weeks: boolean[]): number {
  let w = weeks.length - 1
  if (!weeks[w]) w--
  let n = 0
  while (w >= 0 && weeks[w]) {
    n++
    w--
  }
  return n
}

function Simulator({ now }: { now: number }) {
  const [weeks, setWeeks] = useState<boolean[]>(() => [false, false, true, false, true, true, true, false, true, true, true, false])
  const streak = streakOf(weeks)
  const { start } = weekInfo(now)
  const goals = [
    { name: 'On a Roll', emoji: '🔥', need: 4 },
    { name: 'Unstoppable', emoji: '☄️', need: 12 },
  ]
  return (
    <div className="well">
      <PaneHead
        icon={<Flame />}
        title="Streak simulator"
        sub="Tap the weeks you ship in. Same rule as the realm."
        right={
          <button onClick={() => setWeeks(Array(12).fill(true))} className="shrink-0 font-mono text-[11px] text-brand-300 hover:text-brand-200">
            fill all
          </button>
        }
      />
      <div className="mt-6 grid grid-cols-12 gap-1">
        {weeks.map((on, i) => {
          const isNow = i === weeks.length - 1
          return (
            <button
              key={i}
              onClick={() => setWeeks((w) => w.map((x, j) => (j === i ? !x : x)))}
              aria-label={`${isNow ? 'This week' : `${11 - i} weeks ago`}: ${on ? 'shipped' : 'no release'}`}
              className={`h-11 rounded-[6px] border transition ${
                on ? 'border-brand-400/70 bg-brand-400 shadow-[0_0_16px_-4px_rgb(27_225_255/0.8)]' : 'border-white/[0.08] bg-white/[0.03] hover:border-white/25'
              } ${isNow ? 'ring-1 ring-white/30 ring-offset-2 ring-offset-ink-950' : ''}`}
            />
          )
        })}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[10px] text-ink-400">
        <span>{short(start - 11 * 7 * DAY)}</span>
        <span className="text-ink-200">this week</span>
      </div>

      <div className="mt-6 flex items-end justify-between gap-4 rounded-[14px] border border-white/[0.06] bg-ink-950/60 p-4">
        <div>
          <div className="font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">Your streak</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="display text-[44px] leading-none text-brand-400 tabular-nums">{streak}</span>
            <span className="font-mono text-[12px] text-ink-300">week{streak === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div className="max-w-[190px] text-right text-[12px] leading-snug text-ink-400">
          {!weeks[11] && weeks[10] ? 'This week is still open. Ship before Monday to keep it.' : streak === 0 ? 'Ship this week to start a streak.' : 'A gap of one full week resets it to zero.'}
        </div>
      </div>
      <div className="mt-3 space-y-2.5">
        {goals.map((g) => {
          const got = streak >= g.need
          return (
            <div key={g.name} className="flex items-center gap-3">
              <span className="w-6 text-center text-[17px]">{g.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex justify-between text-[12px]">
                  <span className={got ? 'font-semibold text-ink-100' : 'text-ink-300'}>{g.name}</span>
                  <span className={`font-mono text-[11px] ${got ? 'text-brand-300' : 'text-ink-400'}`}>{got ? 'unlocked' : `${Math.min(streak, g.need)}/${g.need}`}</span>
                </div>
                <Segments value={Math.min(streak, g.need)} total={g.need} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function StreaksConsole({ stats, top, meta }: { stats?: Stats; top: Project[]; meta?: Meta }) {
  const now = useNow(30_000)
  const { start, end } = weekInfo(now)
  const summary = useMemo(() => {
    if (!stats) return null
    const counts = stats.heat.counts.slice(-140)
    return {
      total: counts.reduce((a, b) => a + b, 0),
      active: counts.filter((c) => c > 0).length,
      best: Math.max(0, ...counts),
    }
  }, [stats])

  return (
    <div className="stage">
      <StageGlow />
      <ConsoleBar
        path="shiplog://streaks/global"
        right={
          <>
            <StatusChip live>
              week of <span className="text-ink-100">{short(start)}</span>
            </StatusChip>
            <StatusChip className="max-sm:hidden">
              resets in <span className="text-ink-100">{countdown(end - now)}</span>
            </StatusChip>
          </>
        }
      />
      <div className="grid gap-2.5 p-2.5 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid content-start gap-2.5">
          <div className="well">
            <PaneHead icon={<CalendarDays />} title="Network activity" sub="Releases per day across every project, last 20 weeks." />
            <div className="mt-6 grid grid-cols-3 gap-2">
              <Readout k="Releases · 20w" v={summary ? compact(summary.total) : '…'} />
              <Readout k="Active days" v={summary ? summary.active : '…'} />
              <Readout k="This week" v={stats ? stats.releasesThisWeek : '…'} accent />
            </div>
            <div className="mt-6 overflow-x-auto">{stats ? <Heatmap heat={stats.heat} weeks={20} cell={13} /> : <div className="h-36 animate-pulse rounded-[12px] bg-white/[0.04]" />}</div>
          </div>
          {meta && (
            <div className="well">
              <PaneHead
                icon={<Trophy />}
                title="Achievements"
                sub="Computed by the realm from your record. Nobody grants them."
                right={<span className="shrink-0 rounded-[8px] bg-white/[0.05] px-2 py-1 font-mono text-[11px] text-ink-300">{meta.achievements.length} total</span>}
              />
              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {meta.achievements.map((a) => (
                  <div key={a.id} className="group relative rounded-[14px] border border-white/[0.06] bg-ink-950/60 p-3.5 transition hover:border-brand-400/35 hover:bg-brand-400/[0.04]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid size-10 place-items-center rounded-[11px] bg-white/[0.04] text-[21px] ring-1 ring-white/[0.06] transition group-hover:scale-105">{a.emoji}</span>
                      <span className="font-mono text-[9px] tracking-[0.14em] text-ink-400 uppercase">{BADGE_TAG[a.id] ?? 'Badge'}</span>
                    </div>
                    <div className="mt-3 truncate text-[13px] font-semibold text-ink-100">{a.name}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-ink-400">{a.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid content-start gap-2.5">
          <div className="well">
            <PaneHead icon={<Rocket />} title="Longest streaks" sub="Weeks in a row with at least one release." />
            <div className="mt-6 space-y-2">
              {top.map((p, i) => (
                <a key={p.slug} href={href.project(p.slug)} className="group flex items-center gap-3 rounded-[14px] border border-white/[0.06] bg-ink-950/60 p-3 transition hover:border-brand-400/35">
                  <span className={`display-sm grid size-7 shrink-0 place-items-center rounded-[9px] text-[13px] ${i === 0 ? 'bg-brand-400 text-ink-950' : 'bg-white/[0.06] text-ink-300'}`}>{i + 1}</span>
                  <PixelAvatar seed={p.slug} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold group-hover:text-brand-200">{p.name}</span>
                      <span className="shrink-0 font-mono text-[10.5px] text-ink-400">best {p.bestStreak}w</span>
                    </div>
                    <div className="mt-1.5">
                      <Segments value={Math.min(p.streak, 12)} />
                    </div>
                  </div>
                  <div className="display-sm w-10 text-right text-[19px] leading-none text-brand-400">{p.streak}w</div>
                </a>
              ))}
              {!top.length && <div className="rounded-[14px] border border-dashed border-white/10 p-6 text-center text-sm text-ink-400">No streaks yet. Be the first.</div>}
            </div>
            <a href={href.leaderboard()} className="btn-ghost mt-4 w-full">
              Full leaderboard <ArrowRight className="size-4" />
            </a>
          </div>
          <Simulator now={now} />
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 03 — Backing

const AMOUNTS = [1, 5, 10, 25]

export function BackingConsole({ release, releases = [] }: { release?: Release; releases?: Release[] }) {
  const others = releases.filter((r) => !release || r.slug !== release.slug || r.n !== release.n).slice(0, 3)
  const [amount, setAmount] = useState(5)
  const reactions = release ? Object.values(release.reactions).reduce((a, b) => a + b, 0) : 0
  const ugnot = Math.round(amount * 1e6)
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))

  return (
    <div className="stage">
      <StageGlow />
      <ConsoleBar
        path={`shiplog://backing/${release?.slug ?? 'tips'}`}
        right={
          <>
            <StatusChip>
              fee <span className="text-ink-100">0%</span>
            </StatusChip>
            <StatusChip>
              custody <span className="text-ink-100">none</span>
            </StatusChip>
          </>
        }
      />
      <div className="grid gap-2.5 p-2.5 lg:grid-cols-2">
        <div className="well flex flex-col">
          <PaneHead icon={<Sparkles />} title="React to a live release" sub="The most loved release right now. Reactions are signed in Adena." />
          {release ? (
            <div className="relative mt-6 overflow-hidden rounded-[16px] border border-white/[0.07] bg-ink-950/75 p-5">
              <div className="pointer-events-none absolute -top-16 -right-10 size-40 rounded-full bg-brand-400/[0.07] blur-2xl" />
              <div className="flex items-center gap-3.5">
                <PixelAvatar seed={release.slug} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <a href={href.project(release.slug)} className="font-semibold hover:text-brand-300">
                      {release.projectName}
                    </a>
                    <span className="rounded-[6px] bg-ink-900 px-1.5 py-0.5 font-mono text-xs ring-1 ring-white/10">{release.version}</span>
                  </div>
                  <a href={href.release(release.slug, release.n)} className="display-sm mt-1 block truncate text-[18px] hover:text-brand-300">
                    {release.title}
                  </a>
                </div>
                <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-rose-400/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200 ring-1 ring-rose-400/25">
                  <Heart className="size-3" /> most loved
                </span>
              </div>
              <div className="mt-5 border-t border-white/[0.06] pt-4">
                <ReactionBar r={release} />
              </div>
            </div>
          ) : (
            <div className="mt-6 h-44 animate-pulse rounded-[16px] bg-white/[0.04]" />
          )}
          {release && (
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <Readout k="Reactions" v={reactions} />
              <Readout k="Tipped" v={`${gnot(release.tips)} GNOT`} accent={release.tips > 0} />
              <Readout k="Release" v={`#${release.n} · ${ago(release.at)}`} />
            </div>
          )}
          {others.length > 0 && (
            <div className="mt-auto pt-5">
              <div className="mb-2 flex items-center justify-between font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">
                <span>More to back</span>
                <a href={href.feed()} className="text-brand-300 hover:text-brand-200">
                  live feed →
                </a>
              </div>
              <div className="grid gap-1.5">
                {others.map((r) => (
                  <a key={`${r.slug}/${r.n}`} href={href.release(r.slug, r.n)} className="group flex items-center gap-3 rounded-[12px] border border-white/[0.05] bg-ink-950/50 px-3 py-2.5 transition hover:border-brand-400/35">
                    <PixelAvatar seed={r.slug} size={30} rounded="rounded-[8px]" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold group-hover:text-brand-200">{r.title}</div>
                      <div className="truncate font-mono text-[10.5px] text-ink-400">
                        {r.projectName} {r.version} · {ago(r.at)}
                      </div>
                    </div>
                    <span className={`shrink-0 font-mono text-[11px] ${r.tips > 0 ? 'text-brand-300' : 'text-ink-400'}`}>{r.tips > 0 ? `${gnot(r.tips)} GNOT` : 'tip first'}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-400" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="well flex flex-col">
          <PaneHead icon={<Coins />} title="Tip calculator" sub="Pick an amount and follow it. One transaction, start to end." />
          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {AMOUNTS.map((a) => (
              <button
                key={a}
                onClick={() => setAmount(a)}
                className={`rounded-[10px] border px-3.5 py-2 font-mono text-[12.5px] transition ${amount === a ? 'border-brand-400/60 bg-brand-400/10 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/25 hover:text-ink-100'}`}
              >
                {a} GNOT
              </button>
            ))}
            <label className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-ink-950 px-3 py-1.5 focus-within:border-brand-400/60">
              <input
                type="number"
                min={0.000001}
                step={0.5}
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-16 bg-transparent font-mono text-[12.5px] text-ink-100 outline-none"
                aria-label="Custom tip amount in GNOT"
              />
              <span className="font-mono text-[11px] text-ink-400">GNOT</span>
            </label>
          </div>

          <div className="relative mt-7 flex items-start justify-between">
            <div className="absolute inset-x-12 top-[27px] h-px bg-[repeating-linear-gradient(90deg,rgb(27_225_255/0.6)_0_6px,transparent_6px_12px)]" />
            <div key={amount} className="absolute top-[23px] left-10 size-2.5 rounded-full bg-brand-400 shadow-[0_0_12px_#1be1ff] [animation:tipflow_2.6s_ease-in-out_infinite]" />
            {[
              { icon: Wallet, t: 'Your wallet', s: `− ${fmt(amount)} GNOT`, tone: 'text-ink-300' },
              { icon: ShieldCheck, t: 'Shiplog realm', s: 'holds 0', tone: 'text-ink-400' },
              { icon: Coins, t: 'The builder', s: `+ ${fmt(amount)} GNOT`, tone: 'text-brand-300' },
            ].map((n) => (
              <div key={n.t} className="relative z-10 flex w-28 flex-col items-center text-center">
                <span className="grid size-[54px] place-items-center rounded-[16px] border border-white/10 bg-ink-900 text-brand-400 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.9)]">
                  <n.icon className="size-5" />
                </span>
                <span className="mt-3 text-[13px] font-semibold">{n.t}</span>
                <span className={`font-mono text-[11px] tabular-nums ${n.tone}`}>{n.s}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-[14px] border border-white/[0.06] bg-ink-950/80 p-4 font-mono text-[12px] leading-[1.85]">
            <div className="mb-1 flex justify-between text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">
              <span>MsgCall</span>
              <span>signed in Adena</span>
            </div>
            <div>
              <span className="text-ink-400">func </span>
              <span className="text-sky-300">Tip</span>
              <span className="text-ink-300">(</span>
              <span className="text-emerald-300">"{release?.slug ?? 'project'}"</span>
              <span className="text-ink-300">, </span>
              <span className="text-brand-300">{release?.n ?? 1}</span>
              <span className="text-ink-300">)</span>
            </div>
            <div>
              <span className="text-ink-400">send </span>
              <span className="text-brand-300">{ugnot.toLocaleString('en-US')}</span>
              <span className="text-ink-300">ugnot</span>
            </div>
            <div>
              <span className="text-ink-400">gas  </span>
              <span className="text-ink-300">≤ {GAS_FEE / 1e6} GNOT, paid by you</span>
            </div>
          </div>

          <div className="mt-auto pt-5">
            <div className="mb-2 font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">Realm guards</div>
            <ul className="grid gap-1.5">
              {['Direct wallet calls only: scripts and other realms are refused', "You can't tip your own project", 'Realm-run projects refuse tips: no wallet to pay'].map((t) => (
                <li key={t} className="flex items-center gap-2.5 rounded-[10px] border border-white/[0.05] bg-ink-950/50 px-3.5 py-2.5 text-[13px] text-ink-200">
                  <ShieldCheck className="size-3.5 shrink-0 text-brand-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 04 — Realms

const KEYWORDS = /^(package|import|func|var|return|if|panic|address|realm|int|string)$/

// A small Go highlighter: comments, strings, keywords and called names.
function gnoLine(line: string): ReactNode[] {
  if (line.trimStart().startsWith('//')) return [<span key="c" className="text-ink-400 italic">{line}</span>]
  const out: ReactNode[] = []
  const re = /("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index))
    if (m[1]) out.push(<span key={i++} className="text-emerald-300">{m[1]}</span>)
    else if (m[2]) out.push(<span key={i++} className={KEYWORDS.test(m[2]) ? 'text-violet-300' : 'text-sky-300'}>{m[2]}</span>)
    else out.push(<span key={i++} className={KEYWORDS.test(m[3]) ? 'text-violet-300' : 'text-ink-200'}>{m[3]}</span>)
    last = re.lastIndex
  }
  out.push(line.slice(last))
  return out
}

function tomlLine(line: string): ReactNode[] {
  if (line.startsWith('#')) return [<span key="c" className="text-ink-400 italic">{line}</span>]
  const m = /^(\w+)(\s*=\s*)(.*)$/.exec(line)
  if (!m) return [line]
  return [
    <span key="k" className="text-sky-300">{m[1]}</span>,
    <span key="e" className="text-ink-400">{m[2]}</span>,
    <span key="v" className="text-emerald-300">{m[3]}</span>,
  ]
}

export function RealmsConsole({ releases }: { releases: Release[] }) {
  const { net } = useApp()
  const [file, setFile] = useState<'gno' | 'mod'>('gno')
  const verified = releases.filter((r) => r.realmPath).slice(0, 3)

  const gno = `package my_app

import "${net.realm}"

var admin address

// init runs once, at deploy: the realm registers and ships v1.0.0.
func init(cur realm) {
	admin = cur.Previous().Address()
	shiplog.Register(cross(cur), "my-app", "My App",
		"What it does", "https://…", "tools")
	shiplog.Ship(cross(cur), "my-app", "v1.0.0", "launch",
		"Deployed", "First version is live.", "")
}

// Announce ships a new version from code. Admin only.
func Announce(cur realm, version, title string) int {
	if cur.Previous().Address() != admin {
		panic("only the admin can announce")
	}
	return shiplog.Ship(cross(cur), "my-app", version,
		"feature", title, "", "")
}`
  const mod = `# The package path is the realm's identity. Only code
# deployed at this path can post to the project it
# registers, which is what makes the badge unforgeable.
module = "gno.land/r/you/my_app"
gno = "0.9"`
  const lines = (file === 'gno' ? gno : mod).split('\n')

  return (
    <div className="stage">
      <StageGlow />
      <ConsoleBar
        path="shiplog://realms/my_app"
        right={
          <StatusChip>
            <BadgeCheck className="size-3.5 text-sky-300" /> verified by construction
          </StatusChip>
        }
      />
      <div className="grid gap-2.5 p-2.5 lg:grid-cols-[1.25fr_1fr]">
        <div className="well flex flex-col overflow-hidden p-0 sm:p-0">
          <div className="flex items-center gap-1 border-b border-white/[0.06] px-3 pt-3">
            {(
              [
                ['gno', 'my_app.gno', FileCode2],
                ['mod', 'gnomod.toml', Package],
              ] as const
            ).map(([id, name, Icon]) => (
              <button
                key={id}
                onClick={() => setFile(id)}
                className={`-mb-px flex items-center gap-2 rounded-t-[10px] border border-b-0 px-3.5 py-2 font-mono text-[12px] transition ${file === id ? 'border-white/[0.08] bg-ink-950/80 text-ink-100' : 'border-transparent text-ink-400 hover:text-ink-200'}`}
              >
                <Icon className={`size-3.5 ${file === id ? 'text-brand-400' : ''}`} />
                {name}
              </button>
            ))}
            <span className="ml-auto pr-2 pb-2 font-mono text-[10.5px] text-ink-400">{lines.length} lines · {file === 'gno' ? 'Gno' : 'TOML'}</span>
          </div>
          <div className="min-h-[420px] flex-1 overflow-x-auto bg-ink-950/80 py-4">
            <pre className="font-mono text-[12.5px] leading-[1.75]">
              {lines.map((l, i) => (
                <div key={`${file}-${i}`} className="flex pr-6 hover:bg-white/[0.02]">
                  <span className="w-12 shrink-0 pr-4 text-right text-ink-600 select-none">{i + 1}</span>
                  <span className="text-ink-200 whitespace-pre">{file === 'gno' ? gnoLine(l.replace(/\t/g, '    ')) : tomlLine(l)}</span>
                </div>
              ))}
            </pre>
          </div>
          <div className="flex items-center gap-3 border-t border-white/[0.06] bg-ink-950/50 px-5 py-3.5 font-mono text-[12px]">
            <span className="text-brand-400">$</span>
            <span className="truncate text-ink-300">gnokey maketx addpkg -pkgpath gno.land/r/you/my_app -pkgdir . …</span>
            <span className="ml-auto shrink-0 rounded-full bg-brand-400/10 px-2.5 py-0.5 text-[11px] text-brand-300 ring-1 ring-brand-400/25">ships on deploy</span>
          </div>
        </div>

        <div className="grid content-start gap-2.5">
          <div className="well">
            <PaneHead icon={<ShieldCheck />} title="Who can post" sub="A project belongs to a wallet or to a realm." />
            <div className="mt-6 overflow-hidden rounded-[14px] border border-white/[0.06] text-[12.5px]">
              <div className="grid grid-cols-[1fr_1fr_1fr] bg-white/[0.03] font-mono text-[9.5px] tracking-[0.14em] text-ink-400 uppercase">
                <span className="px-3.5 py-2.5" />
                <span className="px-3.5 py-2.5">Wallet-owned</span>
                <span className="px-3.5 py-2.5 text-sky-300">Realm-owned</span>
              </div>
              {[
                ['Posts by', 'the owner', 'its code only'],
                ['Badge', '—', 'Realm-verified'],
                ['Tips', 'accepted', 'refused'],
                ['Proven by', 'a signature', 'the package path'],
              ].map(([k, a, b]) => (
                <div key={k} className="grid grid-cols-[1fr_1fr_1fr] border-t border-white/[0.05]">
                  <span className="px-3.5 py-2.5 text-ink-400">{k}</span>
                  <span className="px-3.5 py-2.5 text-ink-200">{a}</span>
                  <span className="px-3.5 py-2.5 font-semibold text-ink-100">{b}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="well">
            <PaneHead icon={<Code2 />} title="Verified on this network" sub="Releases posted by realm code, read live." />
            <div className="mt-5 space-y-2">
              {verified.map((r) => (
                <a key={`${r.slug}/${r.n}`} href={href.release(r.slug, r.n)} className="group flex items-center gap-3 rounded-[12px] border border-white/[0.06] bg-ink-950/60 p-3 transition hover:border-sky-400/35">
                  <PixelAvatar seed={r.slug} size={36} rounded="rounded-[10px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13.5px] font-semibold group-hover:text-sky-200">{r.title}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10.5px] text-ink-400">
                      {r.projectName} {r.version} · {r.realmPath.replace(/^gno\.land\/r\//, '…/')}
                    </div>
                  </div>
                  <span className="pill shrink-0 bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30">
                    <ShieldCheck className="size-3" /> verified
                  </span>
                </a>
              ))}
              {!verified.length && (
                <div className="rounded-[12px] border border-dashed border-white/10 p-5 text-center text-[13px] text-ink-400">No realm-posted releases in the latest feed yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Trending rail

export function TrendingConsole({ projects }: { projects: Project[] }) {
  return (
    <section className="stage">
      <StageGlow />
      <ConsoleBar
        path="shiplog://trending/this-week"
        right={
          <>
            <StatusChip live>live</StatusChip>
            <a href={href.explore()} className="flex items-center gap-1.5 rounded-[8px] border border-white/[0.08] bg-ink-950/70 px-2.5 py-1 text-ink-200 transition hover:border-brand-400/40 hover:text-brand-200">
              all projects <ArrowRight className="size-3" />
            </a>
          </>
        }
      />
      <div className="grid gap-2.5 p-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {projects.slice(0, 4).map((p, i) => (
          <a key={p.slug} href={href.project(p.slug)} className="group well relative overflow-hidden p-4 transition hover:-translate-y-0.5 hover:border-brand-400/35 sm:p-5">
            <span className="absolute top-4 right-4 font-mono text-[10.5px] text-ink-400">#{i + 1}</span>
            <PixelAvatar seed={p.slug} size={48} />
            <div className="display-sm mt-4 truncate text-[16px] group-hover:text-brand-300">{p.name}</div>
            <div className="mt-0.5 truncate text-[12.5px] text-ink-400">{p.latest ? `${p.latest.version} · ${ago(p.lastShipped)}` : 'no releases yet'}</div>
            <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-white/[0.06] pt-3.5 font-mono text-[10.5px]">
              <span>
                <span className="block text-ink-100 tabular-nums">{p.releases}</span>
                <span className="text-ink-400">releases</span>
              </span>
              <span>
                <span className="block text-ink-100 tabular-nums">{p.streak}w</span>
                <span className="text-ink-400">streak</span>
              </span>
              <span>
                <span className="block text-ink-100 tabular-nums">{p.reactions}</span>
                <span className="text-ink-400">loves</span>
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
