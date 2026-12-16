export function gnot(ugnot: number, digits = 2): string {
  const v = ugnot / 1_000_000
  if (v === 0) return '0'
  if (v < 0.01) return '<0.01'
  return v.toLocaleString(undefined, { maximumFractionDigits: digits })
}

export function short(addr: string): string {
  return addr.length > 14 ? `${addr.slice(0, 7)}…${addr.slice(-4)}` : addr
}

export function ago(unix: number, now = Date.now() / 1000): string {
  if (!unix) return 'never'
  const d = Math.max(0, now - unix)
  if (d < 60) return 'just now'
  if (d < 3600) return `${Math.floor(d / 60)}m ago`
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`
  if (d < 86400 * 45) return `${Math.floor(d / 86400)}d ago`
  return date(unix)
}

export function date(unix: number): string {
  return new Date(unix * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function plural(n: number, word: string): string {
  return `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`
}

export function compact(n: number): string {
  return Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export const CATEGORY_LABEL: Record<string, string> = {
  defi: 'DeFi', gaming: 'Gaming', social: 'Social', tools: 'Tools', infra: 'Infra',
  ai: 'AI', dao: 'DAO', nft: 'NFT', other: 'Other',
}

export const KIND_STYLE: Record<string, { label: string; emoji: string; cls: string }> = {
  launch: { label: 'Launch', emoji: '🎉', cls: 'text-brand-300 bg-brand-400/10 ring-brand-400/25' },
  feature: { label: 'Feature', emoji: '✨', cls: 'text-sky-300 bg-sky-400/10 ring-sky-400/25' },
  improvement: { label: 'Improvement', emoji: '⚡', cls: 'text-violet-300 bg-violet-400/10 ring-violet-400/25' },
  fix: { label: 'Fix', emoji: '🛠️', cls: 'text-emerald-300 bg-emerald-400/10 ring-emerald-400/25' },
  security: { label: 'Security', emoji: '🔒', cls: 'text-rose-300 bg-rose-400/10 ring-rose-400/25' },
  breaking: { label: 'Breaking', emoji: '⚠️', cls: 'text-orange-300 bg-orange-400/10 ring-orange-400/25' },
}

export const REACTIONS: { id: 'rocket' | 'fire' | 'clap' | 'heart' | 'eyes'; emoji: string; label: string }[] = [
  { id: 'rocket', emoji: '🚀', label: 'Ship it' },
  { id: 'fire', emoji: '🔥', label: 'Fire' },
  { id: 'clap', emoji: '👏', label: 'Applause' },
  { id: 'heart', emoji: '❤️', label: 'Love' },
  { id: 'eyes', emoji: '👀', label: 'Watching' },
]

// Deterministic gradient for a project or address avatar.
export function hue(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 360
}
