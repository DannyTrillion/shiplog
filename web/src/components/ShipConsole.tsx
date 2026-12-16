import { ArrowRight, Braces, Check, Copy, Eye, Play, RotateCcw, Terminal, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../lib/app'
import { useChainHead, useNow } from '../lib/chain'
import { GAS_FEE, GAS_WANTED } from '../lib/config'
import { KIND_STYLE, short } from '../lib/format'
import { Markdown } from '../lib/markdown'
import { href } from '../lib/router'
import { LiveDot } from './Decor'
import { PixelAvatar } from './Pixel'
import { bumps, TEMPLATE } from './ShipComposer'
import { KindBadge } from './ui'

// The realm's own limits (realm/shiplog.gno), so the console rejects exactly
// what the chain would.
const MAX_VERSION = 24
const MAX_TITLE = 100
const MAX_NOTES = 2000
const MAX_LINK = 200
const LATEST = 'v1.3.2'
const SLUG = 'your-project'
// Rough object overhead the realm stores with each release, in bytes.
const OVERHEAD = 720
const DEPOSIT_PER_BYTE = 100 // ugnot

const STEPS = ['Validate', 'Encode MsgCall', 'Sign in Adena', 'Include in block', 'Render on realm']

const bytes = (s: string) => new TextEncoder().encode(s).length

type Check = { id: string; label: string; ok: boolean; why: string }

function checks(version: string, title: string, notes: string, link: string): Check[] {
  const v = version.trim()
  const l = link.trim()
  return [
    {
      id: 'version',
      label: 'Version format',
      ok: v.length > 0 && v.length <= MAX_VERSION && !/\s/.test(v),
      why: `version must be 1-${MAX_VERSION} characters, no spaces`,
    },
    { id: 'new', label: 'New version', ok: v !== LATEST, why: `${SLUG} already shipped ${LATEST}` },
    { id: 'title', label: 'Headline', ok: title.trim().length > 0 && title.length <= MAX_TITLE, why: `title must be 1-${MAX_TITLE} characters` },
    { id: 'notes', label: 'Notes size', ok: bytes(notes) <= MAX_NOTES, why: `notes must be at most ${MAX_NOTES} bytes` },
    {
      id: 'link',
      label: 'Link',
      ok: !l || (l.length <= MAX_LINK && /^https?:\/\//.test(l) && !/[\s<>"'`\\]/.test(l)),
      why: 'link must start with https://',
    },
  ]
}

// Shell-quote an argument for the gnokey command.
function sh(s: string): string {
  if (/^[\w./:@+-]*$/.test(s) && s) return s
  if (!/['\n\\]/.test(s)) return `"${s.replace(/(["$`])/g, '\\$1')}"`
  return `$'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`
}

// Colour a JSON string: keys grey, strings green, numbers cyan.
function highlight(json: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(\d+)\b/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(json))) {
    if (m.index > last) out.push(json.slice(last, m.index))
    if (m[1] && m[2]) out.push(<span key={i++} className="text-ink-400">{m[1]}</span>, m[2])
    else if (m[1]) out.push(<span key={i++} className="text-emerald-300">{m[1]}</span>)
    else out.push(<span key={i++} className="text-brand-300">{m[3]}</span>)
    last = re.lastIndex
  }
  out.push(json.slice(last))
  return out
}

function FieldHead({ n, label, right }: { n: string; label: string; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[10.5px] tracking-[0.18em] text-brand-400">{n}</span>
        <span className="font-mono text-[10.5px] tracking-[0.18em] text-ink-300 uppercase">{label}</span>
      </div>
      {right}
    </div>
  )
}

function Count({ n, max, unit = '' }: { n: number; max: number; unit?: string }) {
  return (
    <span className={`font-mono text-[10.5px] tabular-nums ${n > max ? 'text-rose-300' : n > max * 0.85 ? 'text-amber-300' : 'text-ink-400'}`}>
      {n}/{max}
      {unit}
    </span>
  )
}

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text)
        setDone(true)
        setTimeout(() => setDone(false), 1400)
      }}
      className="flex items-center gap-1.5 rounded-[8px] border border-white/10 bg-ink-950/70 px-2.5 py-1 font-mono text-[11px] text-ink-200 transition hover:border-brand-400/40 hover:text-brand-200"
    >
      {done ? <Check className="size-3.5 text-brand-400" /> : <Copy className="size-3.5" />}
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

type Tab = 'preview' | 'tx' | 'cli'

export function ShipConsole() {
  const { net, address } = useApp()
  const head = useChainHead(net)
  const now = useNow()

  const [version, setVersion] = useState('v1.4.0')
  const [kind, setKind] = useState('feature')
  const [title, setTitle] = useState('Limit orders are here')
  const [notes, setNotes] = useState('- Place **limit orders** on any pair\n- Orders match on-chain, every block\n- Fixed rounding on tiny fills')
  const [link, setLink] = useState('')
  const [tab, setTab] = useState<Tab>('preview')

  // Dry run: -1 idle, 0..STEPS.length-1 running, STEPS.length done.
  const [step, setStep] = useState(-1)
  const [landedAt, setLandedAt] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const t0 = useRef(0)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const list = useMemo(() => checks(version, title, notes, link), [version, title, notes, link])
  const failing = list.find((c) => !c.ok)
  const options = useMemo(() => bumps(LATEST), [])

  const args = [SLUG, version.trim(), kind, title, notes.trim(), link.trim()]
  const payload = args.reduce((a, s) => a + bytes(s), 0)
  const deposit = ((payload + OVERHEAD) * DEPOSIT_PER_BYTE) / 1e6
  const signer = address ?? 'g1…your-address'

  const tx = JSON.stringify(
    {
      type: '/vm.m_call',
      value: { caller: signer, send: '', pkg_path: net.realm, func: 'Ship', args },
      gas_fee: `${GAS_FEE}ugnot`,
      gas_wanted: String(GAS_WANTED),
      chain_id: net.chainId,
    },
    null,
    2,
  )
  const cli = [
    'gnokey maketx call \\',
    `  -pkgpath ${net.realm} \\`,
    '  -func Ship \\',
    ...args.map((a) => `  -args ${sh(a) || '""'} \\`),
    `  -gas-fee ${GAS_FEE}ugnot -gas-wanted ${GAS_WANTED} \\`,
    `  -chainid ${net.chainId} -remote ${net.rpc} \\`,
    '  <your-key>',
  ].join('\n')

  // Any edit resets a finished dry run.
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    if (step >= 0) reset()
  }
  const reset = () => {
    if (timer.current) clearTimeout(timer.current)
    setStep(-1)
    setLandedAt(null)
  }
  const run = () => {
    if (failing) return
    reset()
    t0.current = Date.now()
    setTab('preview')
    let s = 0
    setStep(0)
    const next = () => {
      s += 1
      setStep(s)
      if (s === 3) setLandedAt(head ? head.height + 1 : null)
      if (s < STEPS.length) timer.current = setTimeout(next, s === 2 ? 1100 : 750)
    }
    timer.current = setTimeout(next, 650)
  }
  const done = step >= STEPS.length
  const running = step >= 0 && !done

  const utc = new Date(now).toISOString().slice(11, 19)

  // The log: a ready line and the preflight, then one line per dry-run step.
  const stamp = (offset: number) => new Date((step < 0 ? now : t0.current) + offset).toISOString().slice(11, 19)
  const logLines: { t: string; msg: string; hot?: boolean; bad?: boolean }[] = [
    { t: stamp(0), msg: `ready · ${net.realm}` },
    failing
      ? { t: stamp(0), msg: `preflight failed · ${failing.why}`, bad: true }
      : { t: stamp(0), msg: `preflight ${list.length}/${list.length} passed · ${payload} B payload` },
  ]
  const lineFor = (i: number) =>
    [
      `validated against realm limits`,
      `MsgCall ${net.realm.split('/').pop()}.Ship(${args.length} args) encoded`,
      `signature requested from ${address ? short(address) : 'Adena'}`,
      `included in block #${(landedAt ?? (head ? head.height + 1 : 0)).toLocaleString('en-US')}`,
      `rendered at /p/${SLUG}/8`,
    ][i]
  for (let i = 0; i < Math.min(step, STEPS.length); i++) logLines.push({ t: stamp(650 + i * 800), msg: lineFor(i), hot: i === STEPS.length - 1 })

  return (
    <div className="stage">
      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand-400/50 to-transparent" />

      {/* Console bar: path, live chain head. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.07] px-5 py-3.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-brand-400" />
        </div>
        <span className="font-mono text-[12px] text-ink-300">
          shiplog<span className="text-ink-400">://</span>compose<span className="text-ink-400">/</span>
          <span className="text-brand-300">{SLUG}</span>
        </span>
        <div className="ml-auto flex items-center gap-2 font-mono text-[11.5px]">
          <span className="flex items-center gap-2 rounded-[8px] border border-white/[0.08] bg-ink-950/70 px-2.5 py-1">
            <LiveDot />
            <span className="text-ink-200">{net.chainId}</span>
          </span>
          <span className="rounded-[8px] border border-white/[0.08] bg-ink-950/70 px-2.5 py-1 text-ink-300 tabular-nums max-sm:hidden">
            block <span className="text-ink-100">{head ? `#${head.height.toLocaleString('en-US')}` : '…'}</span>
          </span>
          <span className="rounded-[8px] border border-white/[0.08] bg-ink-950/70 px-2.5 py-1 text-ink-300 tabular-nums max-md:hidden">{utc} UTC</span>
        </div>
      </div>

      <div className="grid gap-2.5 p-2.5 lg:grid-cols-[1fr_1.08fr]">
        {/* Composer */}
        <div className="well space-y-6">
          <div className="flex items-center gap-3 rounded-[14px] border border-white/[0.06] bg-ink-950/60 p-3">
            <PixelAvatar seed={SLUG} size={38} rounded="rounded-[10px]" />
            <div className="min-w-0 leading-tight">
              <div className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Shipping to</div>
              <div className="mt-1 truncate text-[14px] font-semibold">
                Your project <span className="font-mono text-[12px] font-normal text-ink-400">· latest {LATEST}</span>
              </div>
            </div>
            <span className="ml-auto rounded-[8px] bg-white/[0.05] px-2 py-1 font-mono text-[11px] text-ink-300">release #8</span>
          </div>

          <div>
            <FieldHead n="01" label="Version" right={<Count n={version.length} max={MAX_VERSION} />} />
            <div className="flex flex-wrap gap-2">
              <input className="input w-[132px] font-mono" value={version} onChange={(e) => edit(setVersion)(e.target.value)} maxLength={40} aria-label="Version" />
              {options.map((o) => (
                <button
                  key={o.id}
                  onClick={() => edit(setVersion)(o.v)}
                  className={`rounded-[10px] border px-3 text-left transition ${version === o.v ? 'border-brand-400/60 bg-brand-400/10' : 'border-white/10 hover:border-white/25'}`}
                >
                  <span className="block font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{o.label}</span>
                  <span className={`block font-mono text-[12.5px] ${version === o.v ? 'text-brand-200' : 'text-ink-200'}`}>{o.v}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <FieldHead n="02" label="Headline" right={<Count n={title.length} max={MAX_TITLE} />} />
            <input className="input" value={title} onChange={(e) => edit(setTitle)(e.target.value)} maxLength={140} aria-label="Headline" />
          </div>

          <div>
            <FieldHead n="03" label="Type" />
            <div className="grid grid-cols-3 gap-1.5">
              {Object.entries(KIND_STYLE).map(([id, k]) => (
                <button
                  key={id}
                  onClick={() => edit(setKind)(id)}
                  className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-2 text-[12.5px] font-semibold transition ${kind === id ? 'border-brand-400/60 bg-brand-400/10 text-brand-100' : 'border-white/[0.08] text-ink-300 hover:border-white/20 hover:text-ink-100'}`}
                >
                  <span className="text-[14px]">{k.emoji}</span>
                  <span className="truncate">{k.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <FieldHead
              n="04"
              label="Notes · markdown"
              right={
                <span className="flex items-center gap-3">
                  <button onClick={() => edit(setNotes)(TEMPLATE)} className="font-mono text-[10.5px] text-brand-300 hover:text-brand-200">
                    template
                  </button>
                  <Count n={bytes(notes)} max={MAX_NOTES} unit=" B" />
                </span>
              }
            />
            <textarea className="input min-h-[118px] font-mono text-[13px] leading-relaxed" value={notes} onChange={(e) => edit(setNotes)(e.target.value)} aria-label="Notes" />
          </div>

          <div>
            <FieldHead n="05" label="Commit link · optional" />
            <input className="input font-mono text-[13px]" value={link} placeholder="https://github.com/you/repo/commit/…" onChange={(e) => edit(setLink)(e.target.value)} aria-label="Commit link" />
          </div>
        </div>

        {/* Output: preview, the exact transaction, the CLI equivalent. */}
        <div className="well flex flex-col p-0 sm:p-0">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-5">
            <div className="flex rounded-[11px] border border-white/[0.08] bg-ink-950/70 p-1">
              {(
                [
                  ['preview', 'Preview', Eye],
                  ['tx', 'Transaction', Braces],
                  ['cli', 'gnokey', Terminal],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold transition ${tab === id ? 'bg-white/[0.08] text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
            {tab !== 'preview' && <CopyBtn text={tab === 'tx' ? tx : cli} />}
          </div>

          <div className="flex flex-1 flex-col p-4 sm:p-5">
            {tab === 'preview' && (
              <>
                <div className={`relative overflow-hidden rounded-[16px] border bg-ink-950/75 p-5 transition-colors duration-500 sm:p-6 ${done ? 'border-brand-400/45' : 'border-white/[0.07]'}`}>
                  {done && <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-400 to-transparent" />}
                  <div className="flex items-start gap-3.5">
                    <PixelAvatar seed={SLUG} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold">Your project</span>
                        <span className="rounded-[6px] bg-ink-900 px-1.5 py-0.5 font-mono text-xs ring-1 ring-white/10">{version.trim() || 'v?'}</span>
                        <KindBadge kind={kind} />
                        <span className="text-xs text-ink-400">· {done ? 'just now' : 'draft'}</span>
                      </div>
                      <div className="display-sm mt-2 text-[20px] break-words">{title || 'Untitled release'}</div>
                    </div>
                  </div>
                  <div className="mt-4 max-h-[190px] overflow-hidden sm:pl-[60px] [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">
                    <Markdown source={notes} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[
                    ['Block', done && landedAt ? `#${landedAt.toLocaleString('en-US')}` : head ? `#${(head.height + 1).toLocaleString('en-US')} next` : '…', done],
                    ['Timestamp', done ? 'set by the chain' : `${utc} UTC`, false],
                    ['Signer', address ? short(address) : 'your wallet', false],
                    ['Release', `#8 of ${SLUG}`, false],
                  ].map(([k, v, hot]) => (
                    <div key={String(k)} className="min-w-0 rounded-[12px] border border-white/[0.06] bg-ink-950/60 px-3.5 py-2.5">
                      <div className="font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{k}</div>
                      <div className={`mt-0.5 truncate font-mono text-[12.5px] tabular-nums ${hot ? 'text-brand-300' : 'text-ink-100'}`}>{v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex min-h-[112px] flex-1 flex-col rounded-[12px] border border-white/[0.06] bg-ink-950/80 px-3.5 py-3 font-mono text-[11.5px] leading-[1.75]">
                  <div className="mb-1 flex items-center justify-between text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">
                    <span>Log</span>
                    <span>{done ? 'dry run · nothing sent' : running ? 'running' : 'idle'}</span>
                  </div>
                  {logLines.map((l, i) => (
                    <div key={i} className="animate-fade-in truncate text-ink-300">
                      <span className="text-ink-400">{l.t}</span> <span className={l.hot ? 'text-brand-300' : l.bad ? 'text-rose-300' : 'text-ink-200'}>{l.msg}</span>
                    </div>
                  ))}
                  {!done && <span className="animate-blink mt-0.5 inline-block h-3.5 w-1.5 bg-brand-400" />}
                </div>
              </>
            )}
            {tab === 'tx' && (
              <pre className="min-h-[300px] flex-1 overflow-auto rounded-[14px] border border-white/[0.06] bg-ink-950/80 p-4 font-mono text-[12px] leading-[1.7] whitespace-pre-wrap break-all text-ink-200">
                {highlight(tx)}
              </pre>
            )}
            {tab === 'cli' && (
              <pre className="min-h-[300px] flex-1 overflow-auto rounded-[14px] border border-white/[0.06] bg-ink-950/80 p-4 font-mono text-[12px] leading-[1.8] whitespace-pre-wrap break-all text-ink-200">
                <span className="text-brand-400">$ </span>
                {cli}
              </pre>
            )}

            <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
              {[
                ['Payload', `${payload.toLocaleString('en-US')} B`],
                ['Deposit', `≈ ${deposit.toFixed(3)} GNOT`],
                ['Gas cap', `${GAS_FEE / 1e6} GNOT`],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-[12px] border border-white/[0.06] bg-ink-950/60 px-3.5 py-2.5">
                  <div className="truncate font-mono text-[9.5px] tracking-[0.16em] text-ink-400 uppercase">{k}</div>
                  <div className="mt-0.5 truncate font-mono text-[12.5px] text-ink-100 tabular-nums">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Preflight and the dry-run pipeline. */}
      <div className="grid gap-4 border-t border-white/[0.07] px-5 py-5 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="min-w-0">
          {step < 0 ? (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Preflight</span>
                {list.map((c) => (
                  <span
                    key={c.id}
                    className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${c.ok ? 'border-white/[0.08] text-ink-200' : 'border-rose-400/40 bg-rose-400/10 text-rose-200'}`}
                  >
                    {c.ok ? <Check className="size-3 text-brand-400" /> : <X className="size-3" />}
                    {c.label}
                  </span>
                ))}
              </div>
              <div className={`mt-2 font-mono text-[11.5px] ${failing ? 'text-rose-300' : 'text-ink-400'}`}>
                {failing ? `The realm would reject this: "shiplog: ${failing.why}"` : 'Same checks as the realm. Run it to watch the release land, without sending anything.'}
              </div>
            </>
          ) : (
            <div>
              <ol className="flex items-center gap-1.5">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className={`h-1 rounded-full transition-colors duration-300 ${i < step ? 'bg-brand-400' : i === step ? 'animate-pulse bg-brand-400/60' : 'bg-white/[0.08]'}`} />
                    <span className={`truncate font-mono text-[10.5px] tracking-[0.06em] ${i <= step ? 'text-ink-100' : 'text-ink-400'} max-sm:hidden`}>
                      {i < step ? '✓ ' : ''}
                      {s}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-2 font-mono text-[11.5px] text-ink-300">
                {done ? (
                  <>
                    <span className="text-brand-300">Dry run complete.</span> Nothing was sent: connect Adena and ship it for real.
                  </>
                ) : (
                  `${STEPS[step]}…`
                )}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {done ? (
            <button onClick={reset} className="btn-ghost">
              <RotateCcw className="size-4" /> Again
            </button>
          ) : (
            <button onClick={run} disabled={!!failing || running} className="btn-ghost">
              <Play className="size-4" /> {running ? 'Running…' : 'Dry run'}
            </button>
          )}
          <a href={href.new()} className="btn-primary">
            Ship for real <ArrowRight className="size-4" />
          </a>
        </div>
      </div>
    </div>
  )
}
