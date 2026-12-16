import { ArrowLeft, ArrowRight, Box, Clock, Hash, User } from 'lucide-react'
import { ReleaseCard, ReleaseSkeleton } from '../components/Release'
import { Page } from '../components/Shell'
import { Empty } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { short } from '../lib/format'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'

export function ReleasePage({ slug, n }: { slug: string; n: number }) {
  const { address, net } = useApp()
  const res = useApi<{ release: Release; project: Project }>(`release/${slug}/${n}`, { viewer: address ?? undefined })
  if (res.error) {
    return (
      <Page>
        <Empty title="Release not found" action={<a className="btn-ghost" href={href.project(slug)}>Back to project</a>} />
      </Page>
    )
  }
  const d = res.data
  return (
    <Page>
      <div className="mx-auto max-w-3xl">
        <a href={href.project(slug)} className="inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100">
          <ArrowLeft className="size-4" /> {d?.project.name ?? slug}
        </a>
        <div className="mt-5">{d ? <ReleaseCard r={d.release} owner={d.project.owner} showProject full /> : <ReleaseSkeleton />}</div>
        {d && (
          <div className="card mt-4 grid gap-px overflow-hidden bg-white/[0.04] sm:grid-cols-4">
            {[
              { icon: Hash, label: 'Release', value: `#${d.release.n} of ${d.project.releases}` },
              { icon: Box, label: 'Block', value: d.release.height.toLocaleString() },
              { icon: Clock, label: 'Shipped', value: new Date(d.release.at * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) },
              { icon: User, label: 'Posted by', value: d.release.realmPath || short(d.release.author) },
            ].map((x) => (
              <div key={x.label} className="bg-ink-900 px-4 py-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-ink-400 uppercase">
                  <x.icon className="size-3" /> {x.label}
                </div>
                <div className="mt-1 truncate font-mono text-sm text-ink-100">{x.value}</div>
              </div>
            ))}
          </div>
        )}
        {d && (
          <div className="mt-6 flex justify-between text-sm">
            {n > 1 ? (
              <a className="btn-ghost" href={href.release(slug, n - 1)}>
                <ArrowLeft className="size-4" /> Previous
              </a>
            ) : (
              <span />
            )}
            {n < d.project.releases && (
              <a className="btn-ghost" href={href.release(slug, n + 1)}>
                Next <ArrowRight className="size-4" />
              </a>
            )}
          </div>
        )}
        {d && (
          <p className="mt-8 text-center text-xs text-ink-400">
            Stored on-chain in <span className="font-mono">{net.realm}</span>
          </p>
        )}
      </div>
    </Page>
  )
}
