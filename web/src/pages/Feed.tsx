import { Radio } from 'lucide-react'
import { useState } from 'react'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Page } from '../components/Shell'
import { Empty, ErrorBox } from '../components/ui'
import { useApp, usePaged } from '../lib/app'
import { KIND_STYLE } from '../lib/format'
import { href } from '../lib/router'
import type { Release } from '../lib/types'

export function Feed() {
  const { address, connect } = useApp()
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [kind, setKind] = useState('')
  const following = scope === 'following' ? address ?? undefined : undefined
  const res = usePaged<Release>('feed', { kind, following, viewer: address ?? undefined }, 15)

  return (
    <Page>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-[12px] bg-brand-400/10 text-brand-300">
            <Radio className="size-5" />
          </div>
          <div>
            <h1 className="display text-[clamp(2rem,4vw,2.9rem)]">Live feed</h1>
            <p className="text-sm text-ink-400">Every release on Shiplog, newest first.</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <div className="flex rounded-[12px] border border-white/[0.07] bg-ink-900 p-1">
            {(['all', 'following'] as const).map((s) => (
              <button
                key={s}
                onClick={async () => {
                  if (s === 'following' && !address && !(await connect())) return
                  setScope(s)
                }}
                className={`rounded-[8px] px-3.5 py-1.5 text-xs font-semibold capitalize transition ${scope === s ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}
              >
                {s === 'all' ? 'Everyone' : 'Following'}
              </button>
            ))}
          </div>
          <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
            <button
              onClick={() => setKind('')}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${kind === '' ? 'border-brand-400/50 bg-brand-400/10 text-brand-200' : 'border-white/10 text-ink-300'}`}
            >
              All types
            </button>
            {Object.entries(KIND_STYLE).map(([id, k]) => (
              <button
                key={id}
                onClick={() => setKind(id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${kind === id ? 'border-brand-400/50 bg-brand-400/10 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/20'}`}
              >
                {k.emoji} {k.label}
              </button>
            ))}
          </div>
        </div>

        {res.error && <div className="mt-6"><ErrorBox message={res.error} /></div>}
        <div className="mt-6 space-y-3">
          {res.items.map((r) => <ReleaseCard key={`${r.slug}/${r.n}`} r={r} showProject />)}
          {res.loading && res.items.length === 0 && [0, 1, 2, 3].map((i) => <ReleaseSkeleton key={i} />)}
        </div>
        {!res.loading && res.items.length === 0 && !res.error && (
          <Empty
            title={scope === 'following' ? 'Nothing from the projects you follow' : 'No releases match'}
            body={scope === 'following' ? 'Follow projects to fill your feed with their releases.' : 'Try another type.'}
            action={
              <a href={href.explore()} className="btn-ghost">
                Find projects
              </a>
            }
          />
        )}
        {!res.done && res.items.length > 0 && (
          <div className="mt-8 text-center">
            <button className="btn-ghost" onClick={res.more} disabled={res.loading}>
              {res.loading ? 'Loading…' : 'Load older releases'}
            </button>
          </div>
        )}
      </div>
    </Page>
  )
}
