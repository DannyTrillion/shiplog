import { UserMinus, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../lib/app'
import { CATEGORY_LABEL, short } from '../lib/format'
import type { Project } from '../lib/types'
import { Avatar, Field, Modal } from './ui'

const isAddr = (a: string) => /^g1[02-9ac-hj-np-z]{38}$/.test(a.trim())

export function EditProjectModal({
  open,
  onClose,
  project,
  maintainers,
}: {
  open: boolean
  onClose(): void
  project: Project
  maintainers: string[]
}) {
  const { tx } = useApp()
  const [f, setF] = useState(project)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (open) setF(project)
  }, [open, project])
  const save = async () => {
    setBusy(true)
    const ok = await tx('Project updated', 'UpdateProject', [project.slug, f.name.trim(), f.tagline.trim(), f.link.trim(), f.category])
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Edit project">
      <div className="space-y-4">
        <Field label="Name">
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={48} />
        </Field>
        <Field label="Tagline">
          <input className="input" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} maxLength={140} />
        </Field>
        <Field label="Link">
          <input className="input" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" />
        </Field>
        <Field label="Category">
          <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {Object.entries(CATEGORY_LABEL).map(([id, l]) => (
              <option key={id} value={id}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy || !f.name.trim()} onClick={save}>
          {busy ? 'Waiting for Adena…' : 'Save changes'}
        </button>
        <Team project={project} maintainers={maintainers} onTransferred={onClose} />
      </div>
    </Modal>
  )
}

// Team: maintainers can post releases and edit the roadmap; only the owner
// changes the team or hands the project over.
function Team({ project, maintainers, onTransferred }: { project: Project; maintainers: string[]; onTransferred(): void }) {
  const { tx } = useApp()
  const [addr, setAddr] = useState('')
  const [owner, setOwner] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const run = async (label: string, fn: string, args: string[]) => {
    setBusy(true)
    const ok = await tx(label, fn, args)
    setBusy(false)
    return ok
  }
  return (
    <div className="space-y-4 border-t border-white/[0.06] pt-5">
      <Field label="Maintainers" hint="Maintainers can ship releases and edit the roadmap. Up to 10.">
        <div className="space-y-2">
          {maintainers.map((m) => (
            <div key={m} className="flex items-center justify-between gap-2 rounded-[12px] border border-white/[0.06] px-3 py-2">
              <span className="flex items-center gap-2 font-mono text-xs text-ink-300">
                <Avatar seed={m} size={20} rounded="rounded-[8px]" /> {short(m)}
              </span>
              <button
                className="rounded-[8px] p-1 text-ink-400 hover:bg-white/5 hover:text-rose-300 disabled:opacity-40"
                title="Remove maintainer"
                disabled={busy}
                onClick={() => run('Maintainer removed', 'RemoveMaintainer', [project.slug, m])}
              >
                <UserMinus className="size-4" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input className="input font-mono text-xs" placeholder="g1… address" value={addr} onChange={(e) => setAddr(e.target.value)} />
            <button
              className="btn-ghost shrink-0"
              disabled={busy || !isAddr(addr) || maintainers.length >= 10}
              onClick={async () => {
                if (await run('Maintainer added', 'AddMaintainer', [project.slug, addr.trim()])) setAddr('')
              }}
            >
              <UserPlus className="size-4" /> Add
            </button>
          </div>
        </div>
      </Field>
      <Field label="Transfer ownership" hint="The new owner gets full control, and you lose it. This can't be undone by you.">
        <div className="flex gap-2">
          <input
            className="input font-mono text-xs"
            placeholder="g1… new owner"
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value)
              setConfirm(false)
            }}
          />
          <button
            className={`btn-ghost shrink-0 ${confirm ? 'border-rose-400/40 text-rose-300' : ''}`}
            disabled={busy || !isAddr(owner) || owner.trim() === project.owner}
            onClick={async () => {
              if (!confirm) return setConfirm(true)
              if (await run('Ownership transferred', 'TransferOwnership', [project.slug, owner.trim()])) onTransferred()
            }}
          >
            {confirm ? 'Confirm transfer' : 'Transfer'}
          </button>
        </div>
      </Field>
    </div>
  )
}
