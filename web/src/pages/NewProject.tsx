import { Rocket } from 'lucide-react'
import { useState } from 'react'
import { ProjectCard } from '../components/ProjectCard'
import { Page } from '../components/Shell'
import { Field } from '../components/ui'
import { useApp } from '../lib/app'
import { CATEGORY_LABEL } from '../lib/format'
import { go, href } from '../lib/router'

const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .replace(/-+$/, '')
    .slice(0, 32)
}

export function NewProject() {
  const { tx, address, connect } = useApp()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [tagline, setTagline] = useState('')
  const [link, setLink] = useState('')
  const [category, setCategory] = useState('tools')
  const [busy, setBusy] = useState(false)

  const s = slugTouched ? slug : slugify(name)
  const slugOk = s.length >= 3 && s.length <= 32 && SLUG.test(s)
  const linkOk = !link || /^https?:\/\/[^\s<>"'`\\]+$/.test(link)
  const valid = name.trim() && slugOk && linkOk

  const submit = async () => {
    setBusy(true)
    const ok = await tx(`Registered ${name}`, 'Register', [s, name.trim(), tagline.trim(), link.trim(), category])
    setBusy(false)
    if (ok) setTimeout(() => go(href.project(s)), 700)
  }

  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Start your shiplog</h1>
          <p className="mt-2 text-ink-400">Register a project once, then ship releases to it as often as you like. One transaction, about 0.1 GNOT in fees.</p>

          <div className="card mt-8 space-y-5 p-6">
            <Field label="Project name">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lantern DEX" maxLength={48} autoFocus />
            </Field>
            <Field
              label="Slug"
              hint={
                slugOk || !s ? (
                  <>
                    Your page: <span className="font-mono text-ink-200">#/p/{s || 'your-slug'}</span>. Lowercase letters, digits and dashes; it can't change later.
                  </>
                ) : (
                  <span className="text-rose-300">3–32 characters: start with a letter, then a-z, 0-9 and single dashes.</span>
                )
              }
            >
              <input
                className="input font-mono"
                value={s}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value.toLowerCase())
                }}
                placeholder="lantern-dex"
              />
            </Field>
            <Field label="Tagline">
              <input className="input" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="What it does, in one line" maxLength={140} />
            </Field>
            <Field label="Link" hint={!linkOk && <span className="text-rose-300">Use an http(s) URL.</span>}>
              <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/you/project" />
            </Field>
            <div>
              <span className="label">Category</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(CATEGORY_LABEL).map(([id, l]) => (
                  <button
                    key={id}
                    onClick={() => setCategory(id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${category === id ? 'border-brand-400/50 bg-brand-400/10 text-brand-200' : 'border-white/10 text-ink-300 hover:border-white/20'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {address ? (
              <button className="btn-primary w-full py-3" disabled={!valid || busy} onClick={submit}>
                <Rocket className="size-4" /> {busy ? 'Waiting for Adena…' : 'Register project'}
              </button>
            ) : (
              <button className="btn-primary w-full py-3" onClick={connect}>
                Connect Adena to register
              </button>
            )}
          </div>
        </div>
        <div className="lg:pt-24">
          <div className="label">Preview</div>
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
          <p className="mt-4 text-xs text-ink-400">
            After registering, ship your first release from the project page. You can add maintainers and edit details later.
          </p>
        </div>
      </div>
    </Page>
  )
}
