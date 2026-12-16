import { ArrowLeft, ArrowRight, ExternalLink, GitCommitHorizontal, Receipt, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Glow, PanelHead } from '../components/Dash'
import { PixelAvatar } from '../components/Pixel'
import { ReactionBar } from '../components/Release'
import { Page } from '../components/Shell'
import { CategoryBadge, Empty, KindBadge, Skeleton } from '../components/ui'
import { useApi, useApp } from '../lib/app'
import { ago, short } from '../lib/format'
import { gnowebUrl } from '../lib/fresh'
import { Markdown } from '../lib/markdown'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 font-mono text-[10.5px] tracking-[0.16em] text-ink-400 uppercase">{k}</dt>
      <dd className="min-w-0 truncate text-right font-mono text-[12.5px] text-ink-100">{children}</dd>
    </div>
  )
}

export function ReleasePage({ slug, n }: { slug: string; n: number }) {
  const { address, net } = useApp()
  const res = useApi<{ release: Release; project: Project }>(`release/${slug}/${n}`, { viewer: address ?? undefined })
  if (res.error) {
    return (
      <Page>
        <Empty title="Release not found" body={`Project “${slug}” has no release #${n} on this network.`} action={<a className="btn-ghost" href={href.project(slug)}>Back to project</a>} />
      </Page>
    )
  }
  const d = res.data
  if (!d) {
    return (
      <Page>
        <div className="space-y-6">
          <div className="stage space-y-4 p-8">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="stage h-64 animate-pulse" />
            <div className="stage h-64 animate-pulse" />
          </div>
        </div>
      </Page>
    )
  }
  const r = d.release
  const p = d.project

  return (
    <Page>
      <div className="space-y-6">
        <a href={href.project(slug)} className="inline-flex items-center gap-2 text-[13px] text-ink-400 transition hover:text-ink-100">
          <ArrowLeft className="size-4" /> All releases of {p.name}
        </a>

        <section className="stage animate-fade-up p-6 sm:p-8 lg:p-10">
          <Glow />
          <div className="relative">
            <a href={href.project(slug)} className="group inline-flex items-center gap-3.5">
              <PixelAvatar seed={slug} size={48} rounded="rounded-[13px]" />
              <span>
                <span className="display-sm block text-[16px] group-hover:text-brand-300">{p.name}</span>
                <span className="mt-0.5 block font-mono text-[10.5px] tracking-[0.18em] text-ink-400 uppercase">
                  Release {String(r.n).padStart(2, '0')} of {String(p.releases).padStart(2, '0')}
                </span>
              </span>
            </a>
            <div className="mt-7 flex flex-wrap items-center gap-2">
              <span className="rounded-[8px] bg-ink-950 px-2 py-1 font-mono text-[13px] text-ink-100 ring-1 ring-white/10">{r.version}</span>
              <KindBadge kind={r.kind} />
              <CategoryBadge category={p.category} />
              {r.realmPath && (
                <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-sky-400/10 px-2 py-1 text-[12px] font-semibold text-sky-300 ring-1 ring-sky-400/20" title={`Posted by the realm ${r.realmPath}`}>
                  <ShieldCheck className="size-3.5" /> Realm-verified
                </span>
              )}
            </div>
            <h1 className="display mt-5 max-w-4xl text-[clamp(2.1rem,4.6vw,3.4rem)]">{r.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-400">
              <a href={href.builder(r.author)} className="inline-flex items-center gap-2 hover:text-ink-100">
                <PixelAvatar seed={r.author} size={20} rounded="rounded-[6px]" />
                <span className="font-mono">{r.realmPath || short(r.author)}</span>
              </a>
              <span>shipped {ago(r.at)}</span>
              {r.height > 0 && <span className="font-mono">block {r.height.toLocaleString()}</span>}
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="stage p-6 sm:p-8">
            <div className="label">Release notes</div>
            {r.notes ? <Markdown source={r.notes} className="mt-4" /> : <p className="mt-4 text-[15px] text-ink-400">No notes for this release.</p>}
            {r.link && (
              <a href={r.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-6 inline-flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-ink-950/60 px-3.5 py-2 text-[13px] text-ink-200 transition hover:border-white/20 hover:text-ink-100">
                <GitCommitHorizontal className="size-4" /> View source <ExternalLink className="size-3.5" />
              </a>
            )}
            <div className="mt-8 border-t border-white/[0.06] pt-6">
              <div className="label">React or tip</div>
              <ReactionBar r={r} owner={p.owner} />
            </div>
          </section>

          <aside className="space-y-4">
            <div className="stage p-5">
              <PanelHead icon={<Receipt />} title="On-chain receipt" sub="Stored in the realm. Can’t be edited or deleted." />
              <dl className="mt-3 divide-y divide-white/[0.05]">
                <Row k="Release">
                  #{r.n} of {p.releases}
                </Row>
                <Row k="Block">{r.height > 0 ? r.height.toLocaleString() : 'genesis'}</Row>
                <Row k="Shipped">{new Date(r.at * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Row>
                <Row k="Signed by">
                  <a href={href.builder(r.author)} className="hover:text-brand-300" title={r.author}>
                    {short(r.author)}
                  </a>
                </Row>
                <Row k="Network">{net.chainId}</Row>
              </dl>
              <div className="mt-2 rounded-[10px] bg-ink-950/70 px-3 py-2.5 font-mono text-[11px] leading-relaxed break-all text-ink-400">{net.realm}</div>
              {net.id !== 'local' && (
                <a href={gnowebUrl(net, `p/${slug}/${r.n}`)} target="_blank" rel="noreferrer" className="btn-ghost mt-3 w-full text-[13px]">
                  Verify on gnoweb <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {n > 1 ? (
                <a className="stage flex flex-col gap-1 p-4 transition hover:border-white/20" href={href.release(slug, n - 1)}>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-ink-400 uppercase">
                    <ArrowLeft className="size-3" /> Previous
                  </span>
                  <span className="font-mono text-[13px] text-ink-100">#{n - 1}</span>
                </a>
              ) : (
                <span />
              )}
              {n < p.releases && (
                <a className="stage flex flex-col items-end gap-1 p-4 text-right transition hover:border-white/20" href={href.release(slug, n + 1)}>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-ink-400 uppercase">
                    Next <ArrowRight className="size-3" />
                  </span>
                  <span className="font-mono text-[13px] text-ink-100">#{n + 1}</span>
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </Page>
  )
}
