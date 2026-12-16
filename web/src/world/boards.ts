import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { sprite } from '../components/Pixel'
import { KIND_STYLE, ago, gnot } from '../lib/format'
import type { Project, Release } from '../lib/types'

// ---------------------------------------------------------------------------
// In-world screens, drawn on a canvas from live chain data and shown as
// glowing textures: the plaza's feed board, the streak tower's board and the
// signs on the slipway gantry, the vault and the factory.
// ---------------------------------------------------------------------------

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

const CYAN = '#1be1ff'
const DISPLAY = '"Tektur", "Hubot Sans", system-ui, sans-serif'
const MONO = '"JetBrains Mono", ui-monospace, monospace'

// useBoard draws once now and again when the web fonts are ready.
export function useBoard(w: number, h: number, draw: Draw, deps: unknown[]) {
  const canvas = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }, [w, h])
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [canvas])
  useEffect(() => {
    let live = true
    const paint = () => {
      if (!live) return
      const ctx = canvas.getContext('2d')!
      ctx.clearRect(0, 0, w, h)
      draw(ctx, w, h)
      tex.needsUpdate = true
    }
    paint()
    document.fonts?.ready.then(paint)
    const id = setInterval(paint, 30_000)
    return () => {
      live = false
      clearInterval(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, tex, ...deps])
  return tex
}

function frame(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#020304'
  ctx.fillRect(0, 0, w, h)
  // Scanlines and a faint grid, like a port's status display.
  ctx.fillStyle = 'rgba(27,225,255,0.035)'
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2)
  ctx.strokeStyle = 'rgba(27,225,255,0.55)'
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = CYAN
  const c = 26
  for (const [x, y, sx, sy] of [
    [8, 8, 1, 1],
    [w - 8, 8, -1, 1],
    [8, h - 8, 1, -1],
    [w - 8, h - 8, -1, -1],
  ])
    ctx.fillRect(x, y, sx * c, sy * 6), ctx.fillRect(x, y, sx * 6, sy * c)
}

function drawSprite(ctx: CanvasRenderingContext2D, seed: string, x: number, y: number, px: number) {
  const s = sprite(seed)
  const u = px / s.size
  s.cells.forEach((c, i) => {
    if (!c) return
    ctx.fillStyle = c === '#000000' ? '#000' : c
    ctx.fillRect(x + (i % s.size) * u, y + Math.floor(i / s.size) * u, u - 1, u - 1)
  })
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

export function drawFeed(releases: Release[]): Draw {
  return (ctx, w, h) => {
    frame(ctx, w, h)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = CYAN
    ctx.fillRect(48, 54, 18, 18)
    ctx.font = `700 46px ${DISPLAY}`
    ctx.fillText('LIVE FEED', 84, 64)
    ctx.font = `500 24px ${MONO}`
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.textAlign = 'right'
    ctx.fillText('SHIPLOG · ON-CHAIN', w - 48, 64)
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(27,225,255,0.3)'
    ctx.fillRect(48, 106, w - 96, 2)
    const rows = releases.slice(0, 5)
    const rh = (h - 150) / 5
    rows.forEach((r, i) => {
      const y = 124 + i * rh
      ctx.fillStyle = i === 0 ? 'rgba(27,225,255,0.10)' : 'rgba(255,255,255,0.03)'
      ctx.fillRect(40, y + 4, w - 80, rh - 12)
      drawSprite(ctx, r.slug, 56, y + (rh - 8) / 2 - 26, 54)
      ctx.fillStyle = '#f7f7f8'
      ctx.font = `700 34px ${DISPLAY}`
      const name = fit(ctx, r.projectName.toUpperCase(), w * 0.36)
      ctx.fillText(name, 130, y + rh / 2 - 16)
      ctx.font = `400 23px ${MONO}`
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillText(fit(ctx, r.title, w * 0.5), 130, y + rh / 2 + 18)
      ctx.textAlign = 'right'
      ctx.font = `700 30px ${MONO}`
      ctx.fillStyle = CYAN
      ctx.fillText(r.version, w - 60, y + rh / 2 - 16)
      ctx.font = `400 22px ${MONO}`
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillText(`${(KIND_STYLE[r.kind]?.label ?? r.kind).toUpperCase()} · ${ago(r.at)}`, w - 60, y + rh / 2 + 18)
      ctx.textAlign = 'left'
    })
    if (!rows.length) {
      ctx.font = `500 30px ${MONO}`
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillText('Waiting for the first release…', 56, h / 2)
    }
  }
}

export function drawStreaks(top: Project[]): Draw {
  return (ctx, w, h) => {
    frame(ctx, w, h)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = CYAN
    ctx.font = `700 64px ${DISPLAY}`
    ctx.fillText('STREAKS', w / 2, 92)
    ctx.font = `500 22px ${MONO}`
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.fillText('WEEKS SHIPPED IN A ROW', w / 2, 140)
    ctx.textAlign = 'left'
    const rows = top.slice(0, 5)
    const rh = (h - 210) / 5
    const max = Math.max(1, ...rows.map((p) => p.streak))
    rows.forEach((p, i) => {
      const y = 190 + i * rh
      ctx.fillStyle = i === 0 ? 'rgba(27,225,255,0.12)' : 'rgba(255,255,255,0.035)'
      ctx.fillRect(32, y, w - 64, rh - 18)
      ctx.font = `700 54px ${DISPLAY}`
      ctx.fillStyle = i === 0 ? CYAN : 'rgba(255,255,255,0.35)'
      ctx.fillText(String(i + 1), 56, y + 52)
      drawSprite(ctx, p.slug, 116, y + 20, 64)
      ctx.font = `700 34px ${DISPLAY}`
      ctx.fillStyle = '#f7f7f8'
      ctx.fillText(fit(ctx, p.name.toUpperCase(), w - 330), 204, y + 40)
      ctx.textAlign = 'right'
      ctx.font = `700 44px ${DISPLAY}`
      ctx.fillStyle = CYAN
      ctx.fillText(`${p.streak}W`, w - 56, y + 42)
      ctx.textAlign = 'left'
      // A segmented bar for the streak.
      const segs = 12
      const filled = Math.round((p.streak / max) * segs)
      for (let s = 0; s < segs; s++) {
        ctx.fillStyle = s < filled ? CYAN : 'rgba(255,255,255,0.1)'
        ctx.fillRect(204 + s * 22, y + 80, 16, 14)
      }
    })
    if (!rows.length) {
      ctx.font = `500 26px ${MONO}`
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillText('No streaks yet', 56, h / 2)
    }
  }
}

export function drawSign(title: string, sub: string): Draw {
  return (ctx, w, h) => {
    frame(ctx, w, h)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f7f7f8'
    ctx.font = `700 ${Math.round(h * 0.34)}px ${DISPLAY}`
    ctx.fillText(fit(ctx, title.toUpperCase(), w - 80), w / 2, h * 0.42)
    ctx.fillStyle = CYAN
    ctx.font = `600 ${Math.round(h * 0.15)}px ${MONO}`
    ctx.fillText(fit(ctx, sub, w - 80), w / 2, h * 0.75)
  }
}

export { gnot }
