import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ProjectCard, ProjectSkeleton } from '../components/ProjectCard'
import { Page } from '../components/Shell'
import { Empty, ErrorBox } from '../components/ui'
import { usePaged } from '../lib/app'
import { CATEGORY_LABEL } from '../lib/format'
import { go, href } from '../lib/router'
import type { Project } from '../lib/types'

const SORTS = [
  { id: 'trending', label: 'Trending' },
  { id: 'updated', label: 'Recently shipped' },
  { id: 'new', label: 'Newest' },
  { id: 'streak', label: 'Streak' },
  { id: 'supported', label: 'Most tipped' },
  { id: 'releases', label: 'Most releases' },
]

const PAGE = 24

export function Explore({ category }: { category?: string }) {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [sort, setSort] = useState('trending')
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])

  const res = usePaged<Project>('projects', { category, q: debounced, sort }, PAGE)
  const items = res.items
  const total = res.total ?? 0
  const ready = res.total !== undefined

  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Explore projects</h1>
      <p className="mt-2 text-ink-400">Everything being built and shipped on Gno.land.</p>

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
          <input className="input pl-10" placeholder="Search projects by name, slug or tagline" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-ink-900 p-1">
          {SORTS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSort(s.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${sort === s.id ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-100'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-1">
        {[['', 'All'], ...Object.entries(CATEGORY_LABEL)].map(([id, label]) => (
          <button
            key={id}
            onClick={() => go(href.explore(id || undefined))}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              (category ?? '') === id ? 'border-brand-400/50 bg-brand-400/10 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/20'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 text-sm text-ink-400">{ready && `${total} project${total === 1 ? '' : 's'}`}</div>
      {res.error && <ErrorBox message={res.error} />}
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => <ProjectCard key={p.slug} p={p} />)}
        {!ready && res.loading && Array.from({ length: 6 }, (_, i) => <ProjectSkeleton key={i} />)}
      </div>
      {ready && items.length === 0 && (
        <Empty
          title="No projects found"
          body={debounced ? `Nothing matches “${debounced}”.` : 'No one has registered a project here yet.'}
          action={
            <a href={href.new()} className="btn-primary">
              Register yours
            </a>
          }
        />
      )}
      {ready && !res.done && (
        <div className="mt-8 text-center">
          <button className="btn-ghost" onClick={res.more} disabled={res.loading}>
            Load more
          </button>
        </div>
      )}
    </Page>
  )
}
