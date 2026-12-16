import { Coins } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../lib/app'
import { gnot } from '../lib/format'
import { Modal } from './ui'

const PRESETS = [1, 5, 10, 25]

export function TipModal({ open, onClose, slug, n, name, version }: { open: boolean; onClose(): void; slug: string; n: number; name: string; version?: string }) {
  const { tx, balance, net } = useApp()
  const [amount, setAmount] = useState('5')
  const [busy, setBusy] = useState(false)
  const value = Number(amount)
  const ugnot = Math.round(value * 1_000_000)
  const valid = Number.isFinite(value) && ugnot > 0

  const send = async () => {
    setBusy(true)
    const ok = await tx(`Tipped ${gnot(ugnot)} GNOT`, 'Tip', [slug, n], ugnot)
    setBusy(false)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Send a tip">
      <p className="text-sm text-ink-300">
        Support <span className="font-semibold text-ink-100">{name}</span>
        {version && (
          <>
            {' '}for <span className="font-mono text-ink-100">{version}</span>
          </>
        )}
        . The GNOT goes straight to the project owner in the same transaction: Shiplog keeps nothing.
      </p>
      <div className="mt-5 grid grid-cols-4 gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setAmount(String(p))}
            className={`rounded-[12px] border py-2.5 font-mono text-sm font-semibold transition ${
              Number(amount) === p ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200' : 'border-white/10 text-ink-200 hover:border-white/20'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="relative mt-3">
        <input className="input pr-16 text-lg font-semibold" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} aria-label="Amount in GNOT" />
        <span className="absolute top-1/2 right-4 -translate-y-1/2 text-sm font-semibold text-ink-400">GNOT</span>
      </div>
      {balance !== null && (
        <p className="mt-2 text-xs text-ink-400">
          Balance: {gnot(balance)} GNOT on {net.label}
        </p>
      )}
      <button className="btn-primary mt-5 w-full py-3" disabled={!valid || busy} onClick={send}>
        <Coins className="size-4" /> {busy ? 'Waiting for Adena…' : `Tip ${valid ? gnot(ugnot) : ''} GNOT`}
      </button>
    </Modal>
  )
}
