import { useMemo } from 'react'

// Deterministic 32-bit hash (FNV-1a), then a small PRNG from it.
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
function rng(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

// Palettes tuned to sit on the dark, warm UI: a base hue plus gold highlights.
const HUES = [48, 32, 18, 350, 280, 230, 195, 160, 95]

export interface Sprite {
  size: number
  cells: (string | null)[]
  hue: number
}

// sprite builds a mirrored pixel creature for a seed, like an identicon with character.
export function sprite(seed: string, size = 9): Sprite {
  const r = rng(hash(seed))
  const hue = HUES[Math.floor(r() * HUES.length)]
  const body = `hsl(${hue} 72% 56%)`
  const shade = `hsl(${hue} 60% 38%)`
  const light = `hsl(${(hue + 12) % 360} 95% 74%)`
  const gold = '#ffb547'
  const half = Math.ceil(size / 2)
  const cells: (string | null)[] = Array(size * size).fill(null)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < half; x++) {
      // Denser toward the middle so shapes read as a body, not noise.
      const cx = Math.abs(x - (half - 1)) / half
      const cy = Math.abs(y - size / 2) / (size / 2)
      const p = 0.78 - cx * 0.45 - cy * 0.35
      if (r() < p) {
        const k = r()
        const c = k < 0.12 ? gold : k < 0.3 ? light : k < 0.55 ? shade : body
        cells[y * size + x] = c
        cells[y * size + (size - 1 - x)] = c
      }
    }
  }
  // Eyes: two dark pixels in the upper half, mirrored.
  const ey = 2 + Math.floor(r() * 2)
  const ex = 1 + Math.floor(r() * (half - 2))
  cells[ey * size + ex] = '#070b14'
  cells[ey * size + (size - 1 - ex)] = '#070b14'
  return { size, cells, hue }
}

export function PixelSprite({ seed, px = 64, gap = 0.12, className = '' }: { seed: string; px?: number; gap?: number; className?: string }) {
  const s = useMemo(() => sprite(seed), [seed])
  const unit = 1
  return (
    <svg viewBox={`0 0 ${s.size} ${s.size}`} width={px} height={px} className={className} shapeRendering="geometricPrecision" aria-hidden>
      {s.cells.map((c, i) =>
        c ? (
          <rect key={i} x={(i % s.size) + gap / 2} y={Math.floor(i / s.size) + gap / 2} width={unit - gap} height={unit - gap} rx={0.18} fill={c} />
        ) : null,
      )}
    </svg>
  )
}

// PixelAvatar: sprite on a tinted tile.
export function PixelAvatar({ seed, size = 40, rounded = 'rounded-[12px]' }: { seed: string; size?: number; rounded?: string }) {
  const s = useMemo(() => sprite(seed), [seed])
  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden ${rounded}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 35%, hsl(${s.hue} 60% 22%), #121211 75%)`,
        boxShadow: 'inset 0 0 0 1px rgb(255 253 240 / 0.08), inset 0 1px 0 rgb(255 255 255 / 0.08)',
      }}
      aria-hidden
    >
      <PixelSprite seed={seed} px={size * 0.72} />
    </div>
  )
}

// PixelCover: a wide card banner with the sprite, a glow and a dot field.
export function PixelCover({ seed, className = '', children, px = 96 }: { seed: string; className?: string; children?: React.ReactNode; px?: number }) {
  const s = useMemo(() => sprite(seed), [seed])
  return (
    <div
      className={`dots relative grid place-items-center overflow-hidden ${className}`}
      style={{ backgroundColor: '#121211', backgroundImage: `radial-gradient(circle at 50% 60%, hsl(${s.hue} 70% 45% / 0.35), transparent 60%), radial-gradient(rgb(255 255 255 / 0.07) 1px, transparent 1.2px)`, backgroundSize: 'auto, 14px 14px' }}
    >
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
      <PixelSprite seed={seed} px={px} className="relative drop-shadow-[0_12px_18px_rgba(0,0,0,0.6)] transition duration-300 group-hover:scale-110" />
      {children}
    </div>
  )
}

// The Shiplog mark: a pixel sailboat built from rounded squares.
const MARK = [
  '...#....',
  '...##...',
  '...###..',
  '...####.',
  '...#....',
  '########',
  '.######.',
  '..####..',
]
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 8 8" width={size} height={size} aria-hidden>
      {MARK.flatMap((row, y) =>
        row.split('').map((ch, x) =>
          ch === '#' ? <rect key={`${x}-${y}`} x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.22} fill={y >= 5 ? '#ff5b1f' : y === 4 ? '#b8390a' : '#f4ede0'} /> : null,
        ),
      )}
    </svg>
  )
}
