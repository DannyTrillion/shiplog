import { ArrowRight, Check, Copy, ExternalLink, Eye, Flame, PencilLine, Rocket, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../lib/app'
import { KIND_STYLE } from '../lib/format'
import { gnowebUrl, waitFor } from '../lib/fresh'
import { api } from '../lib/gno'
import { Markdown } from '../lib/markdown'
import { go, href } from '../lib/router'
import type { Project } from '../lib/types'
import { Chip } from './Dash'
import { Confetti } from './Launched'
import { PixelAvatar } from './Pixel'
import { KindBadge, Spinner } from './ui'

const SEMVER = /^(v?)(\d+)\.(\d+)\.(\d+)(.*)$/

// bumps suggests the next patch, minor and major versions.
export function bumps(v: string | undefined): { id: string; label: string; v: string }[] {
  const m = v ? SEMVER.exec(v) : null
  if (!m) return [{ id: 'first', label: 'First release', v: 'v0.1.0' }, { id: 'one', label: 'Stable', v: 'v1.0.0' }]
  const [, p, a, b, c] = m
  return [
    { id: 'patch', label: 'Patch', v: `${p}${a}.${b}.${Number(c) + 1}` },
    { id: 'minor', label: 'Minor', v: `${p}${a}.${Number(b) + 1}.0` },
    { id: 'major', label: 'Major', v: `${p}${Number(a) + 1}.0.0` },
  ]
}

export const TEMPLATE = '### What’s new\n- \n\n### Fixes\n- \n'

function Section({ n, title, aside, children }: { n: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="border-b border-white/[0.06] py-6 first:pt-0 last:border-0">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-[11px] tracking-[0.2em] text-brand-400">{n}</span>
          <span className="display-sm text-[15px]">{title}</span>
        </div>
        {aside}
      </div>
      {children}
    </div>
  )
}

type Phase = 'form' | 'confirming' | 'done'

export function ShipComposer({ open, onClose, project }: { open: boolean; onClose(): void; project: Project }) {
  const { tx, net, address } = useApp()
  const [version, setVersion] = useState('')
  const [kind, setKind] = useState('feature')
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [link, setLink] = useState('')
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<Phase>('form')
  const [shippedN, setShippedN] = useState(0)
  const [copied, setCopied] = useState(false)
  const options = useMemo(() => bumps(project.latest?.version), [project.latest?.version])

  useEffect(() => {
    if (!open) return
    setVersion(options[0].v)
    setPhase('form')
    setKind(project.latest ? 'feature' : 'launch')
  }, [open, options, project.latest])

  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && phase !== 'confirming' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [open, phase, onClose])

  if (!open) return null

  const dupe = !!project.latest && version.trim() === project.latest.version
  const linkOk = !link || /^https?:\/\/[^\s<>"'`\\]+$/.test(link)
  const valid = !!version.trim() && !!title.trim() && notes.length <= 2000 && linkOk && !dupe
  const k = KIND_STYLE[kind]

  const submit = async () => {
    setBusy(true)
    const n = project.releases + 1
    const ok = await tx(`Shipped ${version.trim()}`, 'Ship', [project.slug, version.trim(), kind, title.trim(), notes, link.trim()])
    setBusy(false)
    if (!ok) return
    setShippedN(n)
    setPhase('confirming')
    await waitFor(() => api(net, `release/${project.slug}/${n}`), 25, 1000)
    setPhase('done')
  }

  const reset = () => {
    setTitle('')
    setNotes('')
    setLink('')
    setPreview(false)
    onClose()
  }

  const releaseUrl = `${location.origin}${location.pathname}${href.release(project.slug, shippedN)}`

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal aria-label={`Ship a release of ${project.name}`}>
      <div className="animate-fade-in absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => phase !== 'confirming' && (phase === 'done' ? reset() : onClose())} />

      {phase === 'form' ? (
        <div className="animate-fade-up relative flex max-h-[94svh] w-full flex-col overflow-hidden rounded-t-[24px] pb-[env(safe-area-inset-bottom)] sm:pb-0 border border-white/10 bg-ink-900 shadow-[0_40px_120px_-30px_rgb(0_0_0/1)] sm:max-w-[1040px] sm:rounded-[24px]">
          <header className="flex items-center gap-3.5 border-b border-white/[0.06] px-6 py-4">
            <PixelAvatar seed={project.slug} size={38} rounded="rounded-[11px]" />
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">Ship a release · {net.label}</div>
              <div className="display-sm truncate text-[17px]">{project.name}</div>
            </div>
            {project.latest && <span className="hidden font-mono text-[11.5px] text-ink-400 sm:block">latest {project.latest.version}</span>}
            <button onClick={onClose} className="grid size-9 place-items-center rounded-[10px] text-ink-400 transition hover:bg-white/5 hover:text-ink-100" aria-label="Close">
              <X className="size-4" />
            </button>
          </header>

          <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="p-6 sm:p-7">
              <Section n="01" title="Version" aside={dupe && <span className="text-[12px] text-rose-300">Already used by the latest release</span>}>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input className="input h-11 font-mono sm:w-40" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1.2.0" maxLength={24} aria-label="Version" />
                  <div className="flex flex-wrap gap-1.5">
                    {options.map((o) => (
                      <Chip key={o.id} on={version === o.v} onClick={() => setVersion(o.v)}>
                        <span className="text-ink-400">{o.label}</span> <span className="font-mono">{o.v}</span>
                      </Chip>
                    ))}
                  </div>
                </div>
              </Section>

              <Section n="02" title="Headline" aside={<span className="font-mono text-[11px] text-ink-400">{title.length}/100</span>}>
                <input className="input h-11" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What’s new, in one line" maxLength={100} autoFocus aria-label="Title" />
              </Section>

              <Section n="03" title="Type">
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(KIND_STYLE).map(([id, s]) => (
                    <Chip key={id} on={kind === id} onClick={() => setKind(id)}>
                      {s.emoji} {s.label}
                    </Chip>
                  ))}
                </div>
              </Section>

              <Section
                n="04"
                title="Notes"
                aside={
                  <div className="flex items-center gap-1 text-[12px]">
                    {!notes && !preview && (
                      <button onClick={() => setNotes(TEMPLATE)} className="mr-1 rounded-[8px] px-2 py-1 text-brand-300 hover:bg-white/5">
                        Use template
                      </button>
                    )}
                    <button onClick={() => setPreview(false)} className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 ${!preview ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}>
                      <PencilLine className="size-3" /> Write
                    </button>
                    <button onClick={() => setPreview(true)} className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 ${preview ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}>
                      <Eye className="size-3" /> Preview
                    </button>
                  </div>
                }
              >
                {preview ? (
                  <div className="min-h-[180px] rounded-[12px] border border-white/10 bg-ink-950/60 px-4 py-3">
                    {notes ? <Markdown source={notes} /> : <span className="text-sm text-ink-400">Nothing to preview.</span>}
                  </div>
                ) : (
                  <textarea
                    className="input min-h-[180px] font-mono text-[13px] leading-relaxed"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={'- Added dark mode\n- Fixed a crash when …\n\nMarkdown works: **bold**, `code`, [links](https://…)'}
                    aria-label="Notes"
                  />
                )}
                <div className={`mt-1.5 text-right font-mono text-[11px] ${notes.length > 2000 ? 'text-rose-300' : 'text-ink-400'}`}>{notes.length} / 2000</div>
              </Section>

              <Section n="05" title="Link" aside={!linkOk ? <span className="text-[12px] text-rose-300">Use an http(s) URL</span> : <span className="text-[12px] text-ink-400">Optional</span>}>
                <input className="input h-11" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/you/project/commit/…" aria-label="Commit or changelog link" />
              </Section>
            </div>

            <aside className="border-t border-white/[0.06] bg-ink-950/50 p-6 lg:border-t-0 lg:border-l">
              <div className="label">Preview</div>
              <div className="rounded-[18px] border border-white/[0.07] bg-ink-850/80 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[8px] bg-ink-950 px-1.5 py-0.5 font-mono text-xs text-ink-200 ring-1 ring-white/10">{version || 'v?'}</span>
                  <KindBadge kind={kind} />
                  <span className="text-xs text-ink-400">· just now</span>
                </div>
                <div className={`display-sm mt-2 text-[18px] leading-snug ${title ? 'text-ink-100' : 'text-ink-400'}`}>{title || 'Your headline'}</div>
                <div className="mt-2 max-h-48 overflow-hidden">{notes ? <Markdown source={notes} /> : <p className="text-[13.5px] text-ink-400">Your notes show here.</p>}</div>
              </div>
              <ul className="mt-5 space-y-2.5 text-[12.5px] text-ink-400">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-brand-400" /> Signed by {address ? 'your wallet' : 'you'}, timestamped by the chain
                </li>
                <li className="flex gap-2">
                  <Flame className="mt-0.5 size-3.5 shrink-0 text-brand-400" /> Counts toward this week’s streak
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-brand-400" /> Permanent: releases can’t be edited or deleted
                </li>
              </ul>
            </aside>
          </div>

          <footer className="flex items-center justify-between gap-4 border-t border-white/[0.06] px-6 py-4">
            <span className="hidden text-[12.5px] text-ink-400 sm:block">
              {k?.emoji} {k?.label} · one transaction, at most 0.1 GNOT gas
            </span>
            <button className="btn-primary h-11 w-full px-6 sm:w-auto" disabled={!valid || busy} onClick={submit}>
              {busy ? <Spinner /> : <Rocket className="size-4" />} {busy ? 'Waiting for Adena…' : `Ship ${version.trim() || 'it'}`}
            </button>
          </footer>
        </div>
      ) : (
        <div className="animate-fade-up relative w-full overflow-hidden rounded-t-[26px] border border-white/10 bg-ink-900 shadow-[0_40px_120px_-30px_rgb(0_0_0/1)] sm:max-w-[460px] sm:rounded-[26px]">
          {phase === 'done' && <Confetti />}
          {phase === 'done' && (
            <button onClick={reset} className="absolute top-4 right-4 grid size-8 place-items-center rounded-[9px] border border-white/10 text-ink-300 hover:text-ink-100" aria-label="Close">
              <X className="size-4" />
            </button>
          )}
          <div className="relative p-7 sm:p-8">
            <div className={`grid size-14 place-items-center rounded-[16px] ${phase === 'done' ? 'bg-brand-400 text-ink-950' : 'text-brand-400 ring-1 ring-brand-400/40'}`}>
              {phase === 'done' ? <Rocket className="size-6" /> : <Spinner className="size-6" />}
            </div>
            <div className="mt-6 font-mono text-[10.5px] tracking-[0.2em] text-brand-400 uppercase">
              {project.name} · release #{shippedN}
            </div>
            <h2 className="display mt-2.5 text-[clamp(2rem,7vw,2.5rem)]">{phase === 'done' ? (<>Shipped <span style={{ textTransform: 'none' }}>{version}</span>.</>) : 'Shipping…'}</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-ink-300">
              {phase === 'done' ? (
                <>
                  <span className="font-semibold text-ink-100">{title}</span> is on the record: signed, timestamped and permanent. It counts toward this week’s streak.
                </>
              ) : (
                'The block is in. Waiting for the realm to serve your release…'
              )}
            </p>
            {phase === 'done' && (
              <div className="animate-fade-up mt-7 space-y-2.5">
                <button
                  className="btn-primary h-12 w-full"
                  onClick={() => {
                    reset()
                    go(href.release(project.slug, shippedN))
                  }}
                >
                  View release <ArrowRight className="size-4" />
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    className="btn-ghost"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(releaseUrl).catch(() => {})
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1600)
                    }}
                  >
                    {copied ? <Check className="size-4 text-brand-400" /> : <Copy className="size-4" />} {copied ? 'Copied' : 'Copy link'}
                  </button>
                  <button className="btn-ghost" onClick={reset}>
                    Done
                  </button>
                </div>
                {net.id !== 'local' && (
                  <a href={gnowebUrl(net, `p/${project.slug}/${shippedN}`)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 pt-2 text-[12.5px] text-ink-400 hover:text-ink-100">
                    Verify on gnoweb <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

