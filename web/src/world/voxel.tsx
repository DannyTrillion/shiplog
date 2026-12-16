import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { sprite } from '../components/Pixel'

// ---------------------------------------------------------------------------
// Voxel models: a list of solid voxels drawn as one InstancedMesh, plus a list
// of glowing voxels drawn unlit and bright enough for bloom to catch.
// ---------------------------------------------------------------------------

export type V3 = [number, number, number]
export type Vox = { p: V3; c: string }
export type Model = { solid: Vox[]; glow: Vox[] }

const BOX = new THREE.BoxGeometry(1, 1, 1)

function useInstances(voxels: Vox[]) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    voxels.forEach((v, i) => {
      m.makeTranslation(v.p[0], v.p[1], v.p[2])
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, c.set(v.c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [voxels])
  return ref
}

// A standard material that also glows a little in its own instance colors, so
// mascots read in full color against the dark harbor.
const selfLit = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 })
selfLit.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance += vColor.rgb * 0.42;\n#endif')
}
selfLit.customProgramCacheKey = () => 'self-lit'
const plain = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 })

export function Solid({ voxels, shadows = true, lit = false }: { voxels: Vox[]; shadows?: boolean; lit?: boolean }) {
  const ref = useInstances(voxels)
  if (!voxels.length) return null
  return <instancedMesh ref={ref} args={[BOX, lit ? selfLit : plain, voxels.length]} castShadow={shadows} receiveShadow />
}

export function Glow({ voxels, intensity = 5 }: { voxels: Vox[]; intensity?: number }) {
  const ref = useInstances(voxels)
  const color = useMemo(() => new THREE.Color(intensity, intensity, intensity), [intensity])
  if (!voxels.length) return null
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, voxels.length]}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  )
}

export function VoxModel({ model, size, glow = 5, lit, children, ...rest }: { model: Model; size: number; glow?: number; lit?: boolean; children?: React.ReactNode } & React.ComponentProps<'group'>) {
  return (
    <group {...rest}>
      <group scale={size}>
        <Solid voxels={model.solid} lit={lit} />
        <Glow voxels={model.glow} intensity={glow} />
        {children}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Noise and palette
// ---------------------------------------------------------------------------

export function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export const pick = <T,>(list: T[], r: number) => list[Math.floor(r * list.length) % list.length]

export const C = {
  cream: '#ececef',
  signal: '#151518',
  iron: '#1d1d21',
  ironDark: '#121215',
  lamp: '#a8f5ff',
  lampHot: '#ffffff',
  window: '#5fe9ff',
  accent: '#1be1ff',
}
export const STONE = ['#4a4a50', '#3e3e44', '#55555c', '#36363b']

// ---------------------------------------------------------------------------
// The lighthouse (voxel 0.25): striped tower, gallery and lantern room.
// ---------------------------------------------------------------------------

export function lighthouseModel(): Model & { lampY: number } {
  const solid: Vox[] = []
  const glow: Vox[] = []
  const H = 54
  const R = (y: number) => 6.6 - (y - 4) * 0.045
  for (let y = 0; y < 4; y++)
    for (let x = -9; x <= 9; x++)
      for (let z = -9; z <= 9; z++) {
        const d = Math.hypot(x, z)
        if (d <= 8.6 && (d > 7.3 || y === 3)) solid.push({ p: [x, y, z], c: pick(STONE, hash2(x, z + y)) })
      }
  for (let y = 4; y <= H; y++) {
    const r = R(y)
    const band = Math.floor((y - 4) / 9) % 2 === 0 ? C.cream : C.signal
    for (let x = -8; x <= 8; x++)
      for (let z = -8; z <= 8; z++) {
        const d = Math.hypot(x, z)
        if (d > r || d <= r - 1.5) continue
        const front = x + z > 0 && Math.abs(x - z) <= 1.5
        if (front && y <= 11) solid.push({ p: [x, y, z], c: '#0e0e11' })
        else if (front && (y === 22 || y === 23 || y === 38 || y === 39)) glow.push({ p: [x, y, z], c: C.window })
        else solid.push({ p: [x, y, z], c: band })
      }
  }
  const rg = R(H) + 2.4
  for (let x = -9; x <= 9; x++)
    for (let z = -9; z <= 9; z++) {
      const d = Math.hypot(x, z)
      if (d <= rg) solid.push({ p: [x, H + 1, z], c: C.iron })
      if (d <= rg && d > rg - 1) {
        if ((x + z) % 2 === 0) solid.push({ p: [x, H + 2, z], c: C.ironDark })
        solid.push({ p: [x, H + 3, z], c: C.ironDark })
      }
    }
  for (let y = H + 2; y <= H + 9; y++)
    for (let x = -4; x <= 4; x++)
      for (let z = -4; z <= 4; z++) {
        const d = Math.hypot(x, z)
        if (d > 3.7) continue
        if (d > 2.7) {
          const post = Math.round(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 2 === 0 && d > 3.2
          if (post || y === H + 2 || y === H + 9) solid.push({ p: [x, y, z], c: C.ironDark })
          else glow.push({ p: [x, y, z], c: C.lamp })
        } else if (d <= 1.2 && y >= H + 4 && y <= H + 7) glow.push({ p: [x, y, z], c: C.lampHot })
      }
  for (let j = 0; j < 5; j++) {
    const rr = 4.6 - j * 1.05
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z)
        if (d <= rr && (d > rr - 1.3 || j === 4)) solid.push({ p: [x, H + 10 + j, z], c: j === 0 ? C.accent : C.iron })
      }
  }
  solid.push({ p: [0, H + 15, 0], c: C.accent }, { p: [0, H + 16, 0], c: C.accent })
  return { solid, glow, lampY: H + 5.5 }
}

// ---------------------------------------------------------------------------
// Mascots: a project's pixel creature, extruded into a chunky voxel figure on
// two little legs. Its eyes and cyan accents glow.
// ---------------------------------------------------------------------------

function cssColor(c: string) {
  const m = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(c)
  if (!m) return c
  return '#' + new THREE.Color().setHSL(+m[1] / 360, +m[2] / 100, +m[3] / 100).getHexString()
}

export function mascotModel(seed: string): Model & { height: number } {
  const sp = sprite(seed)
  const n = sp.size
  const solid: Vox[] = []
  const glow: Vox[] = []
  let bottom = 0
  for (let i = 0; i < sp.cells.length; i++) if (sp.cells[i]) bottom = Math.max(bottom, Math.floor(i / n))
  const LEGS = 2
  const half = (n - 1) / 2
  for (let y = 0; y <= bottom; y++)
    for (let x = 0; x < n; x++) {
      const c = sp.cells[y * n + x]
      if (!c) continue
      const px = x - half
      const py = bottom - y + LEGS
      const ax = Math.abs(px)
      const depth = ax <= 1.5 ? 2 : ax <= 3 ? 1 : 0
      const face = c === '#000000' ? '#ffffff' : c === '#1be1ff' ? C.accent : null
      for (let z = -depth; z <= depth; z++) {
        if (face && z === depth) glow.push({ p: [px, py, z], c: face })
        else solid.push({ p: [px, py, z], c: face === '#ffffff' ? '#101014' : cssColor(c) })
      }
    }
  // Legs under the two columns either side of the middle, down to the ground.
  for (const lx of [Math.floor(half) - 2, Math.ceil(half) + 2]) {
    let low = -1
    for (let y = bottom; y >= 0; y--)
      if (sp.cells[y * n + lx]) {
        low = bottom - y + LEGS
        break
      }
    const top = low < 0 ? LEGS : Math.min(low, LEGS + 2)
    for (let y = 0; y < top; y++) solid.push({ p: [lx - half, y, 0], c: y === 0 ? '#0c0c0f' : '#2a2a30' })
  }
  return { solid, glow, height: bottom + 1 + LEGS }
}
