import { useMemo } from 'react'
import type { Heat } from '../lib/types'

// Heatmap draws daily release counts as a week-by-week grid, Monday on top.
export function Heatmap({ heat, weeks = 20, cell = 12, gap = 3 }: { heat: Heat; weeks?: number; cell?: number; gap?: number }) {
  const { cols, total, months } = useMemo(() => {
    const lastDay = heat.firstDay + heat.counts.length - 1
    // Unix day 4 was a Monday; align the grid end to this week's Sunday.
    const dow = (lastDay - 4) % 7 // 0 = Monday
    const end = lastDay + (6 - dow)
    const start = end - weeks * 7 + 1
    const cols: { day: number; count: number; future: boolean }[][] = []
    let total = 0
    const months: { col: number; label: string }[] = []
    let lastMonth = -1
    for (let w = 0; w < weeks; w++) {
      const col = []
      for (let d = 0; d < 7; d++) {
        const day = start + w * 7 + d
        const idx = day - heat.firstDay
        const count = idx >= 0 && idx < heat.counts.length ? heat.counts[idx] : 0
        total += count
        col.push({ day, count, future: day > lastDay })
      }
      const m = new Date(col[0].day * 86400000).getUTCMonth()
      if (m !== lastMonth) {
        months.push({ col: w, label: new Date(col[0].day * 86400000).toLocaleString(undefined, { month: 'short', timeZone: 'UTC' }) })
        lastMonth = m
      }
      cols.push(col)
    }
    return { cols, total, months }
  }, [heat, weeks])

  const shade = (n: number) =>
    n === 0 ? 'rgb(255 255 255 / 0.055)' : n === 1 ? '#5a220c' : n === 2 ? '#a83a10' : n <= 4 ? '#ff5b1f' : '#ffb547'
  const w = weeks * (cell + gap) - gap
  const h = 7 * (cell + gap) - gap + 16

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${total} releases in the last ${weeks} weeks`}>
        {months.map((m) => (
          <text key={m.col} x={m.col * (cell + gap)} y={10} className="fill-ink-400" fontSize={9}>
            {m.label}
          </text>
        ))}
        {cols.map((col, x) =>
          col.map((c, y) => (
            <rect
              key={c.day}
              x={x * (cell + gap)}
              y={16 + y * (cell + gap)}
              width={cell}
              height={cell}
              rx={2.5}
              fill={c.future ? 'transparent' : shade(c.count)}
            >
              <title>{`${new Date(c.day * 86400000).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' })}: ${c.count} release${c.count === 1 ? '' : 's'}`}</title>
            </rect>
          )),
        )}
      </svg>
      <div className="mt-2 flex items-center justify-between text-xs text-ink-400">
        <span>
          <span className="font-semibold text-ink-200">{total}</span> release{total === 1 ? '' : 's'} in {weeks} weeks
        </span>
        <span className="flex items-center gap-1">
          Less
          {[0, 1, 2, 3, 5].map((n) => (
            <span key={n} className="size-2.5 rounded-[2px]" style={{ background: shade(n) }} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}
