import { Check, ListChecks, Rocket, X } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Chip, Metric, MobileHead, PageHead, PanelHead, StatStrip } from '../components/Dash'
import { useMobile } from '../lib/media'
import { LaunchedModal, type Launch, type LaunchPhase } from '../components/Launched'
import { ProjectCard } from '../components/ProjectCard'
import { Page } from '../components/Shell'
import { Spinner } from '../components/ui'
import { useApp } from '../lib/app'
import { CATEGORY_LABEL } from '../lib/format'
import { markFresh, waitFor } from '../lib/fresh'
import { api } from '../lib/gno'

const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .replace(/-+$/, '')
    .slice(0, 32)
}

function Step({ n, title, sub, children }: { n: string; title: string; sub: string; children: ReactNode }) {
  return (
    <div className="grid gap-5 border-b border-white/[0.06] py-8 max-md:gap-4 max-md:py-6 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[190px_minmax(0,1fr)]">
      <div>
        <div className="font-mono text-[11px] tracking-[0.2em] text-brand-400">{n}</div>
        <div className="display-sm mt-2 text-[17px]">{title}</div>
        <p className="mt-1 text-[13px] leading-snug text-ink-400">{sub}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  )
}

function Label({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <span className="label mb-0">{children}</span>
      {hint && <span className="text-[11.5px] text-ink-400">{hint}</span>}
    </div>
  )
}

type SlugState = 'idle' | 'checking' | 'free' | 'taken'

export function NewProject() {
  const { tx, address, connect, net, refresh } = useApp()
  const mobile = useMobile()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [tagline, setTagline] = useState('')
  const [link, setLink] = useState('')
  const [category, setCategory] = useState('tools')
  const [busy, setBusy] = useState(false)
  const [launch, setLaunch] = useState<Launch | null>(null)
  const [phase, setPhase] = useState<LaunchPhase>('confirming')
  const [slugState, setSlugState] = useState<SlugState>('idle')

  const s = slugTouched ? slug : slugify(name)
  const slugOk = s.length >= 3 && s.length <= 32 && SLUG.test(s)
  const linkOk = !link || /^https?:\/\/[^\s<>"'`\\]+$/.test(link)
  const valid = !!name.trim() && slugOk && linkOk && slugState !== 'taken'

  // Check the slug against the realm as the builder types.
  useEffect(() => {
    if (!slugOk || launch) {
      setSlugState('idle')
      return
    }
    setSlugState('checking')
    let live = true
    const t = setTimeout(() => {
      api(net, `project/${s}`).then(
        () => live && setSlugState('taken'),
        () => live && setSlugState('free'),
      )
    }, 350)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [s, slugOk, net, launch])

  const submit = async () => {
    setBusy(true)
    const info = { slug: s, name: name.trim(), tagline: tagline.trim(), category }
    const ok = await tx(`Registered ${info.name}`, 'Register', [s, info.name, info.tagline, link.trim(), category])
    setBusy(false)
    if (!ok) return
    markFresh(s)
    setPhase('confirming')
    setLaunch(info)
    // Wait until the realm actually serves the new project before calling it live.
    const found = await waitFor(() => api(net, `project/${s}`), 25, 1000)
    setPhase(found ? 'live' : 'slow')
    refresh()
  }

  const close = useCallback(() => setLaunch(null), [])

  const slugHint =
    slugState === 'checking' ? (
      <span className="inline-flex items-center gap-1.5">
        <Spinner className="size-3" /> Checking
      </span>
    ) : slugState === 'free' ? (
      <span className="inline-flex items-center gap-1 text-emerald-300">
        <Check className="size-3.5" /> Available
      </span>
    ) : slugState === 'taken' ? (
      <span className="inline-flex items-center gap-1 text-rose-300">
        <X className="size-3.5" /> Taken
      </span>
    ) : undefined

  return (
    <Page>
      <div className="space-y-6 max-md:space-y-4">
        {mobile ? (
          <MobileHead eyebrow={`Launch · ${net.label}`} title="Launch your" accent="shiplog" sub="Register once, then ship releases as often as you like.">
            <StatStrip items={[['Transaction', '1'], ['Gas cap', '0.1 GNOT'], ['Fee', '0']]} />
          </MobileHead>
        ) : (
        <PageHead
          icon={<Rocket />}
          eyebrow={`Launch · ${net.label}`}
          title="Launch your"
          accent="shiplog"
          sub="Register a project once, then ship releases to it as often as you like. Your page, history and streak live in the realm, signed by you."
          right={
            <div className="grid grid-cols-3 gap-2.5 lg:w-[400px]">
              <Metric label="Transactions" value="1" sub="to register" />
              <Metric label="Gas cap" value="0.1" sub="GNOT, at most" />
              <Metric label="Shiplog fee" value="0" sub="no cut, ever" accent />
            </div>
          }
        />
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="stage p-6 max-md:p-5 sm:p-8">
            <Step n="01" title="Identity" sub="The name people see, and the address of its page.">
              <div>
                <Label hint={`${name.length}/48`}>Project name</Label>
                <input className="input h-12 text-[15px]" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lantern DEX" maxLength={48} autoFocus />
              </div>
              <div>
                <Label hint={slugHint}>Slug</Label>
                <div className={`flex h-12 items-center overflow-hidden rounded-[10px] border bg-ink-950 transition focus-within:ring-4 focus-within:ring-brand-400/10 ${s && !slugOk ? 'border-rose-400/40' : 'border-white/10 focus-within:border-brand-400/60'}`}>
                  <span className="flex h-full items-center border-r border-white/[0.07] bg-white/[0.02] px-3.5 font-mono text-[13px] text-ink-400">#/p/</span>
                  <input
                    className="h-full flex-1 bg-transparent px-3.5 font-mono text-[14px] text-ink-100 outline-none placeholder:text-ink-400"
                    value={s}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(e.target.value.toLowerCase())
                    }}
                    placeholder="lantern-dex"
                    aria-label="Slug"
                  />
                </div>
                <p className={`mt-2 text-[12px] ${s && !slugOk ? 'text-rose-300' : 'text-ink-400'}`}>
                  {s && !slugOk ? '3–32 characters: start with a letter, then a-z, 0-9 and single dashes.' : 'Lowercase letters, digits and dashes. It can’t change later.'}
                </p>
              </div>
            </Step>

            <Step n="02" title="Pitch" sub="One line on what it does, and where to find it.">
              <div>
                <Label hint={`${tagline.length}/140`}>Tagline</Label>
                <input className="input h-12" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Order-book exchange with on-chain matching" maxLength={140} />
              </div>
              <div>
                <Label hint={!linkOk && <span className="text-rose-300">Use an http(s) URL</span>}>Link · optional</Label>
                <input className="input h-12" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/you/project" />
              </div>
            </Step>

            <Step n="03" title="Category" sub="Where it shows up in Explore.">
              <div className="flex flex-wrap gap-2">
                {Object.entries(CATEGORY_LABEL).map(([id, l]) => (
                  <Chip key={id} on={category === id} onClick={() => setCategory(id)}>
                    {l}
                  </Chip>
                ))}
              </div>
            </Step>

            <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono text-[11px] tracking-[0.12em] text-ink-400 uppercase">
                Signed with Adena · {net.label} {net.chainId}
              </span>
              {address ? (
                <button className="btn-primary h-12 px-6" disabled={!valid || busy} onClick={submit}>
                  {busy ? <Spinner /> : <Rocket className="size-4" />} {busy ? 'Waiting for Adena…' : 'Register project'}
                </button>
              ) : (
                <button className="btn-primary h-12 px-6" onClick={connect}>
                  Connect Adena to register
                </button>
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <div className="stage p-5 max-md:hidden">
              <div className="label">Live preview</div>
              <div className="pointer-events-none">
                <ProjectCard
                  p={{
                    slug: s || 'your-project',
                    name: name || 'Your project',
                    tagline,
                    link,
                    category,
                    owner: address ?? '',
                    realmPath: '',
                    created: 0,
                    releases: 0,
                    followers: 0,
                    reactions: 0,
                    tips: 0,
                    streak: 0,
                    bestStreak: 0,
                    lastShipped: 0,
                    latest: null,
                  }}
                />
              </div>
            </div>
            <div className="stage p-5">
              <PanelHead icon={<ListChecks />} title="What happens next" />
              <ol className="mt-5 space-y-4">
                {[
                  ['Ship your first release', 'Version, type and notes. One transaction each time.'],
                  ['Build a streak', 'Ship at least once a week, Monday to Sunday UTC.'],
                  ['Get backed', 'People react, follow and tip you in GNOT, straight to your wallet.'],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-white/[0.05] font-mono text-[11px] text-ink-300">{i + 1}</span>
                    <span>
                      <span className="block text-[13.5px] font-semibold text-ink-100">{t}</span>
                      <span className="block text-[12.5px] leading-snug text-ink-400">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </div>
      <LaunchedModal launch={launch} phase={phase} onClose={close} />
    </Page>
  )
}
