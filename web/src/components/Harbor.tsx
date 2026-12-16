import { Environment, Html, Sparkles, Stars } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import * as THREE from 'three'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'
import { sprite } from './Pixel'

// ---------------------------------------------------------------------------
// A dusk harbor in voxels. Every model is a list of voxels drawn as one
// InstancedMesh (one draw call), plus a second list of glowing voxels (lamps,
// lit windows) drawn unlit and bright enough for the bloom pass to catch.
// ---------------------------------------------------------------------------

type V3 = [number, number, number]
type Vox = { p: V3; c: string }
type Model = { solid: Vox[]; glow: Vox[] }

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

function Solid({ voxels, shadows = true }: { voxels: Vox[]; shadows?: boolean }) {
  const ref = useInstances(voxels)
  if (!voxels.length) return null
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, voxels.length]} castShadow={shadows} receiveShadow>
      <meshStandardMaterial roughness={0.78} metalness={0.04} envMapIntensity={0.55} />
    </instancedMesh>
  )
}

function Glow({ voxels, intensity = 5 }: { voxels: Vox[]; intensity?: number }) {
  const ref = useInstances(voxels)
  const color = useMemo(() => new THREE.Color(intensity, intensity, intensity), [intensity])
  if (!voxels.length) return null
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, voxels.length]}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  )
}

// A model at a voxel size. Children ride along in the model's voxel space.
function VoxModel({ model, size, glow = 5, children, ...rest }: { model: Model; size: number; glow?: number; children?: React.ReactNode } & React.ComponentProps<'group'>) {
  return (
    <group {...rest}>
      <group scale={size}>
        <Solid voxels={model.solid} />
        <Glow voxels={model.glow} intensity={glow} />
        {children}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Palette: night sea, signal orange, lantern amber, lighthouse cream.
// ---------------------------------------------------------------------------

const C = {
  cream: '#ececef',
  signal: '#151518',
  signalDark: '#0c0c0e',
  iron: '#1d1d21',
  ironDark: '#121215',
  wood: '#3b3b41',
  woodLight: '#47474e',
  woodDark: '#27272c',
  lamp: '#a8f5ff',
  lampHot: '#ffffff',
  window: '#5fe9ff',
  accent: '#1be1ff',
}
const STONE = ['#4a4a50', '#3e3e44', '#55555c', '#36363b']
const GRASS = ['#222226', '#28282d', '#1d1d21', '#2e2e33', '#252529']
const SAND = ['#6a6a70', '#5e5e64', '#74747a']

// ---------------------------------------------------------------------------
// Noise
// ---------------------------------------------------------------------------

function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function noise(x: number, z: number) {
  const xi = Math.floor(x)
  const zi = Math.floor(z)
  const xf = x - xi
  const zf = z - zi
  const u = xf * xf * (3 - 2 * xf)
  const v = zf * zf * (3 - 2 * zf)
  const a = hash2(xi, zi)
  const b = hash2(xi + 1, zi)
  const c = hash2(xi, zi + 1)
  const d = hash2(xi + 1, zi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x: number, z: number) => noise(x, z) * 0.6 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.1
const pick = <T,>(list: T[], r: number) => list[Math.floor(r * list.length) % list.length]

// ---------------------------------------------------------------------------
// Island (voxel 0.5): a rocky isle with a hill for the lighthouse.
// ---------------------------------------------------------------------------

const ISLE = 0.5
const HILL = { i: -7, k: -6 }

function isleHeight(i: number, k: number) {
  const d = Math.hypot(i * 0.92, k * 1.12) / 24
  const n = fbm(i * 0.085 + 3.1, k * 0.085 + 7.3)
  let e = (1 - d) * 6.5 + (n - 0.5) * 5
  e += Math.exp(-((i - HILL.i) ** 2 + (k - HILL.k) ** 2) / 70) * 5.5
  return e < 0.35 ? -3 : Math.floor(e)
}

function islandModel(): Model {
  const solid: Vox[] = []
  const N = 30
  const hAt = (i: number, k: number) => (Math.abs(i) > N || Math.abs(k) > N ? -3 : isleHeight(i, k))
  for (let i = -N; i <= N; i++) {
    for (let k = -N; k <= N; k++) {
      const h = hAt(i, k)
      if (h < 0) continue
      const low = Math.min(hAt(i + 1, k), hAt(i - 1, k), hAt(i, k + 1), hAt(i, k - 1))
      const steep = h - low >= 2
      const r = hash2(i * 3.7, k * 1.3)
      for (let y = Math.max(-2, low); y <= h; y++) {
        let c: string
        if (y === h) c = h <= 0 ? pick(SAND, r) : steep ? pick(STONE, r) : h === 1 && r < 0.5 ? pick(SAND, r * 2) : pick(GRASS, r)
        else if (y <= 0) c = '#141417'
        else c = STONE[(y + Math.floor(fbm(i * 0.3, k * 0.3) * 4)) % STONE.length]
        solid.push({ p: [i, y, k], c })
      }
      // Tufts of tall grass and the odd flower on gentle ground.
      if (!steep && h >= 2 && r > 0.93) solid.push({ p: [i, h + 1, k], c: r > 0.985 ? '#1be1ff' : pick(GRASS, r * 7) })
    }
  }
  return { solid, glow: [] }
}

// World-space height of the island's surface at x,z (or -1 for water).
function groundY(x: number, z: number) {
  const h = isleHeight(Math.round(x / ISLE), Math.round(z / ISLE))
  return h < 0 ? -1 : (h + 0.5) * ISLE
}

// ---------------------------------------------------------------------------
// Lighthouse (voxel 0.25), keeper's cottage, piers, crates.
// ---------------------------------------------------------------------------

function lighthouseModel(): Model & { lampY: number } {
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

function cottageModel(): Model {
  const solid: Vox[] = []
  const glow: Vox[] = []
  const W = 8
  const D = 5
  const Hh = 9
  for (let x = -W; x <= W; x++)
    for (let z = -D; z <= D; z++)
      for (let y = 0; y < Hh; y++) {
        if (Math.abs(x) !== W && Math.abs(z) !== D && y > 0) continue
        const win = z === D && y >= 3 && y <= 5 && ((x >= -6 && x <= -4) || (x >= 3 && x <= 5))
        const sideWin = Math.abs(x) === W && y >= 3 && y <= 5 && Math.abs(z) <= 1
        const door = z === D && x >= -1 && x <= 0 && y <= 5
        if (win || sideWin) glow.push({ p: [x, y, z], c: C.window })
        else solid.push({ p: [x, y, z], c: door ? '#2a2a2f' : y < 2 ? pick(STONE, hash2(x, y)) : (x + y) % 5 === 0 ? '#cfcfd4' : '#dadade' })
      }
  for (let j = 0; j <= D + 1; j++) {
    const y = Hh + j
    for (let x = -W - 1; x <= W + 1; x++) {
      const zz = D + 1 - j
      for (const z of zz === 0 ? [0] : [-zz, zz]) solid.push({ p: [x, y, z], c: (x + j) % 2 ? '#1b1b1f' : '#151518' })
    }
    for (const x of [-W, W]) for (let z = -(D - j); z <= D - j; z++) solid.push({ p: [x, y, z], c: '#dadade' })
  }
  for (let y = Hh; y <= Hh + D + 4; y++) for (let x = W - 3; x <= W - 2; x++) for (let z = -3; z <= -2; z++) solid.push({ p: [x, y, z], c: pick(STONE, hash2(x * y, z)) })
  return { solid, glow }
}

// A pier along +x, deck at y=0, with posts into the water and a lantern post at the end.
function pierModel(len: number): Model {
  const solid: Vox[] = []
  const glow: Vox[] = []
  for (let x = 0; x < len; x++) {
    for (let z = -3; z <= 3; z++) solid.push({ p: [x, 0, z], c: x % 3 === 2 ? C.woodDark : (x + z) % 4 === 0 ? C.woodLight : C.wood })
    if (x % 6 === 0 || x === len - 1) for (const z of [-4, 4]) for (let y = -7; y <= 1; y++) solid.push({ p: [x, y, z], c: C.woodDark })
  }
  for (let y = 1; y <= 9; y++) solid.push({ p: [len - 1, y, 3], c: C.ironDark })
  solid.push({ p: [len - 1, 10, 3], c: C.iron }, { p: [len - 1, 12, 3], c: C.iron })
  glow.push({ p: [len - 1, 11, 3], c: C.lamp })
  return { solid, glow }
}

function cargoModel(seed: number): Model {
  const solid: Vox[] = []
  const crate = (ox: number, oy: number, oz: number, s: number, c: string, edge: string) => {
    for (let x = 0; x < s; x++)
      for (let y = 0; y < s; y++)
        for (let z = 0; z < s; z++) {
          const e = [x === 0 || x === s - 1, y === 0 || y === s - 1, z === 0 || z === s - 1].filter(Boolean).length >= 2
          solid.push({ p: [ox + x, oy + y, oz + z], c: e ? edge : c })
        }
  }
  crate(0, 0, 0, 4, '#45454c', '#28282d')
  crate(4, 0, 1, 4, '#52525a', '#28282d')
  if (seed % 2) crate(1, 4, 1, 3, C.accent, '#0b8fa6')
  // A barrel.
  for (let y = 0; y < 5; y++)
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) {
        const d = Math.hypot(x, z)
        if (d <= (y === 0 || y === 4 ? 1.6 : 2.1) && (d > 1 || y === 4)) solid.push({ p: [x - 4, y, z + 2], c: y === 1 || y === 3 ? C.ironDark : '#34343a' })
      }
  return { solid, glow: [] }
}

// ---------------------------------------------------------------------------
// Ships. The project's pixel creature is painted on the sails.
// ---------------------------------------------------------------------------

function shipModel(seed: string, big: boolean): Model {
  const solid: Vox[] = []
  const glow: Vox[] = []
  const sp = sprite(seed)
  const hue = sp.hue
  const L = big ? 44 : 28
  const W = big ? 13 : 9
  const D = big ? 7 : 5
  void hue
  const hullDark = '#111114'
  const hullMid = '#1d1d22'
  const half = L / 2
  const widthAt = (x: number, y: number) => {
    const t = x / half
    const wb = (W / 2) * (t > 0 ? 1 - t ** 2.4 : 1 - 0.3 * (-t) ** 3)
    return Math.round(wb * (0.5 + (0.5 * y) / D))
  }
  for (let x = -half; x <= half; x++) {
    for (let y = 0; y <= D; y++) {
      const zm = widthAt(x, y)
      if (zm < 0) continue
      for (let z = -zm; z <= zm; z++) {
        const edge = Math.abs(z) === zm
        if (y === D) solid.push({ p: [x, y, z], c: edge ? hullMid : x % 2 ? C.wood : C.woodLight })
        else if (edge || y === 0 || x === -half || x === half) solid.push({ p: [x, y, z], c: y === D - 1 ? C.accent : y < D / 2 ? hullDark : hullMid })
      }
    }
    const zd = widthAt(x, D)
    if (zd >= 1) for (const z of [-zd, zd]) solid.push({ p: [x, D + 1, z], c: hullMid })
  }
  // Sterncastle with lit windows (big) or a small cabin (sloop).
  const cx0 = -half
  const cx1 = -half + (big ? 9 : 7)
  const ch = big ? 5 : 3
  for (let x = cx0; x <= cx1; x++) {
    const zm = Math.max(1, widthAt(x, D) - (big ? 0 : 2))
    for (let y = D + 1; y <= D + ch; y++)
      for (let z = -zm; z <= zm; z++) {
        const shell = x === cx0 || x === cx1 || Math.abs(z) === zm || y === D + ch
        if (!shell) continue
        const win = y >= D + 2 && y <= D + ch - 1 && ((x === cx0 && Math.abs(z) % 3 === 1) || (Math.abs(z) === zm && (x - cx0) % 3 === 1))
        if (win) glow.push({ p: [x, y, z], c: C.window })
        else solid.push({ p: [x, y, z], c: y === D + ch ? C.woodLight : hullMid })
      }
  }
  glow.push({ p: [cx0 - 1, D + ch + 2, 0], c: C.lamp })
  solid.push({ p: [cx0 - 1, D + ch + 1, 0], c: C.ironDark }, { p: [cx0 - 1, D + ch + 3, 0], c: C.ironDark })
  // Bowsprit.
  for (let i = 0; i < (big ? 11 : 7); i++) solid.push({ p: [half + i, D + 1 + Math.floor(i * 0.45), 0], c: C.woodDark })

  const paint = (u: number, v: number, base: string) => {
    // u,v in 0..1 over the sail; the sprite sits in the middle 70%.
    const su = (u - 0.15) / 0.7
    const sv = (v - 0.12) / 0.7
    if (su < 0 || su >= 1 || sv < 0 || sv >= 1) return base
    const cell = sp.cells[Math.floor(sv * sp.size) * sp.size + Math.floor(su * sp.size)]
    // The creature in ink on the sail, its accents in signal cyan.
    return cell == null ? base : cell === C.accent ? C.accent : '#141418'
  }
  const masts = big ? [Math.round(L * 0.16), -Math.round(L * 0.1)] : [Math.round(L * 0.08)]
  masts.forEach((mx, mi) => {
    const mh = big ? (mi === 0 ? 40 : 34) : 30
    for (let y = D; y <= D + mh; y++) solid.push({ p: [mx, y, 0], c: C.woodDark })
    glow.push({ p: [mx, D + mh + 1, 0], c: C.lamp })
    if (big) {
      // Square sails, billowing forward, with a yard on top.
      const sw = mi === 0 ? 11 : 9
      const sh = mi === 0 ? 22 : 18
      const y0 = D + (mi === 0 ? 12 : 10)
      for (let z = -sw - 1; z <= sw + 1; z++) solid.push({ p: [mx + 1, y0 + sh + 1, z], c: C.woodDark })
      for (let yy = 0; yy <= sh; yy++)
        for (let z = -sw; z <= sw; z++) {
          const b = Math.round(3.2 * (1 - (z / sw) ** 2) * Math.sin((Math.PI * yy) / sh))
          const c = mi === 0 ? paint((z + sw) / (2 * sw), 1 - yy / sh, C.cream) : (yy + Math.abs(z)) % 9 === 0 ? '#dcdce0' : C.cream
          solid.push({ p: [mx + 1 + b, y0 + yy, z], c })
        }
      // Pennant.
      for (let i = 1; i <= 5; i++) for (let j = 0; j < (i < 4 ? 2 : 1); j++) solid.push({ p: [mx - i, D + mh - j, 0], c: C.accent })
    } else {
      // Fore-and-aft mainsail with a gentle belly.
      const sl = 15
      const sh = 24
      for (let yy = 0; yy <= sh; yy++) {
        const w = Math.round(sl * (1 - yy / sh))
        for (let xx = 0; xx <= w; xx++) {
          const b = Math.round(1.6 * Math.sin((Math.PI * xx) / Math.max(w, 1)))
          solid.push({ p: [mx - 1 - xx, D + 3 + yy, b], c: paint(1 - xx / sl, 1 - yy / sh, C.cream) })
        }
      }
      for (let xx = 0; xx <= sl + 1; xx++) solid.push({ p: [mx - 1 - xx, D + 2, 0], c: C.woodDark })
      // Jib.
      for (let yy = 0; yy <= 16; yy++) for (let xx = 0; xx <= Math.round(8 * (1 - yy / 16)); xx++) solid.push({ p: [mx + 2 + xx, D + 2 + yy, 0], c: '#dcdce0' })
    }
  })
  return { solid, glow }
}

// ---------------------------------------------------------------------------
// Sky, water, light
// ---------------------------------------------------------------------------

const CAM = new THREE.Vector3(64, 26, 72)
const LOOK0 = new THREE.Vector3(-2, 5, -4)
const UP = new THREE.Vector3(0, 1, 0)
const FWD = LOOK0.clone().sub(CAM).normalize()
const RIGHT = FWD.clone().cross(UP).normalize()
// On wide screens, look a little left of the island so it sits right of the
// headline. On narrow ones, centre it.
function lookFor(aspect: number) {
  const k = THREE.MathUtils.clamp((aspect - 0.9) / 0.8, 0, 1)
  return LOOK0.clone().addScaledVector(RIGHT, -17 * k).addScaledVector(UP, 13 * (1 - k))
}
// The sun sets behind the island, a little to its right.
const SUN = CAM.clone().addScaledVector(FWD.clone().setY(0).normalize(), 260).addScaledVector(RIGHT, 30).setY(20)
const SUN_DIR = SUN.clone().normalize()

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`
const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSun; uniform vec3 uSea; uniform float uBoost;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
  col = mix(col, uZenith, smoothstep(0.18, 0.75, h));
  float s = max(dot(d, normalize(uSun)), 0.0);
  float low = 1.0 - smoothstep(0.0, 0.45, h);
  col += uGlow * uBoost * (pow(s, 5.0) * 0.55 * low + pow(s, 48.0) * 0.9);
  if (h < 0.0) col = mix(uHorizon * 0.7, uSea, smoothstep(0.0, -0.12, h));
  gl_FragColor = vec4(col, 1.0);
}`

// boost scales the sun's glow: the reflection map gets a dimmer sun so the
// water shows a sheen, not a glare.
function SkyDome({ boost = 1 }: { boost?: number }) {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color('#000000') },
      uMid: { value: new THREE.Color('#020304') },
      uHorizon: { value: new THREE.Color('#0a0d10') },
      uGlow: { value: new THREE.Color('#0b3540') },
      uSun: { value: SUN_DIR },
      uSea: { value: new THREE.Color('#000000') },
      uBoost: { value: boost },
    }),
    [boost],
  )
  return (
    <mesh scale={300} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial vertexShader={SKY_VERT} fragmentShader={SKY_FRAG} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  )
}

function waveY(x: number, z: number, t: number) {
  return Math.sin(x * 0.32 + t * 0.9) * 0.14 + Math.cos(z * 0.26 + t * 0.7) * 0.14 + Math.sin((x + z) * 0.09 + t * 0.45) * 0.22
}

// A wireframe ocean: calm in the harbor, rolling swells further out, fading
// into the dark. A black floor underneath hides what sits below the surface.
function Water() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 320, 160, 160)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  const calm = useMemo(() => {
    const out = new Float32Array(base.length / 3)
    for (let i = 0; i < out.length; i++) {
      const d = Math.hypot(base[i * 3], base[i * 3 + 2])
      out[i] = THREE.MathUtils.smoothstep(d, 16, 60)
    }
    return out
  }, [base])
  useFrame(({ clock }) => {
    const pos = geo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    const t = clock.elapsedTime
    for (let i = 0, v = 0; i < arr.length; i += 3, v++) {
      const x = base[i]
      const z = base[i + 2]
      const swell = Math.sin(x * 0.045 + t * 0.35) * Math.cos(z * 0.05 - t * 0.25) * 4.5 + Math.sin((x - z) * 0.08 + t * 0.5) * 1.2
      arr[i + 1] = -0.35 + waveY(x, z, t) + swell * calm[v]
    }
    pos.needsUpdate = true
  })
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.75, 0]}>
        <planeGeometry args={[320, 320]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh geometry={geo}>
        <meshBasicMaterial color="#8a919b" wireframe transparent opacity={0.26} />
      </mesh>
    </>
  )
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

// useLabelFade hides a label while its anchor sits behind the hero copy (left side).
function useLabelFade(anchor: React.RefObject<THREE.Object3D | null>) {
  const label = useRef<HTMLDivElement>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    const a = anchor.current
    const el = label.current
    if (!a || !el) return
    if (size.width < size.height) {
      el.style.opacity = '0'
      return
    }
    a.getWorldPosition(v)
    v.y += 6
    v.project(camera)
    const show = v.x > 0.2 && v.x < 0.95 && v.y < 0.88 && v.z < 1
    el.style.opacity = show ? '1' : '0'
    el.style.pointerEvents = show ? 'auto' : 'none'
  })
  return label
}

function Label({ title, sub, to, live, innerRef }: { title: string; sub: string; to: string; live?: boolean; innerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={innerRef} className="transition-opacity duration-300">
      <a
        href={to}
        className="pointer-events-auto flex -translate-x-1/2 items-center gap-2 rounded-[4px] border border-white/15 bg-ink-950/75 px-2.5 py-1.5 whitespace-nowrap shadow-xl backdrop-blur transition hover:border-brand-400/60"
      >
        <span className={`size-1.5 rounded-[1px] ${live ? 'animate-pulse bg-brand-400' : 'bg-ember'}`} />
        <span className="text-[12px] font-semibold text-ink-100">{title}</span>
        <span className="font-mono text-[10.5px] text-brand-300">{sub}</span>
      </a>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Scene pieces
// ---------------------------------------------------------------------------

type Mooring = { pos: V3; rot: number }

function Boat({ project, at, labels, lift = 0 }: { project: Project; at: Mooring; labels: boolean; lift?: number }) {
  const ref = useRef<THREE.Group>(null)
  const model = useMemo(() => shipModel(project.slug, false), [project.slug])
  const label = useLabelFade(ref)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    g.position.y = at.pos[1] + waveY(at.pos[0], at.pos[2], t) * 0.85
    g.rotation.z = Math.sin(t * 1.1 + at.pos[0]) * 0.035
    g.rotation.x = Math.cos(t * 0.8 + at.pos[2]) * 0.03
  })
  return (
    <group ref={ref} position={at.pos} rotation={[0, at.rot, 0]}>
      <VoxModel model={model} size={0.2} position={[0, -0.6, 0]} glow={2.6} />
      {labels && (
        <Html position={[0, 8 + lift, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <Label innerRef={label} title={project.name} sub={project.latest?.version ?? 'new'} to={href.project(project.slug)} />
        </Html>
      )}
    </group>
  )
}

// The flagship: the latest release sails out toward the sunset on a loop.
function Flagship({ release, from, labels }: { release: Release; from: V3; labels: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const model = useMemo(() => shipModel(release.slug, true), [release.slug])
  const curve = useMemo(() => {
    const out = SUN.clone().setY(0).normalize()
    const side = new THREE.Vector3(-out.z, 0, out.x)
    const p0 = new THREE.Vector3(...from)
    return new THREE.CatmullRomCurve3([
      p0.clone().addScaledVector(side, 3),
      p0.clone().addScaledVector(out, 10).addScaledVector(side, 9),
      p0.clone().addScaledVector(out, 30).addScaledVector(side, 12),
      p0.clone().addScaledVector(out, 60).addScaledVector(side, 8),
      p0.clone().addScaledVector(out, 95).addScaledVector(side, 2),
    ])
  }, [from])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const label = useLabelFade(ref)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const period = 40
    const t = clock.elapsedTime + 6
    const u = (t % period) / period
    curve.getPointAt(u, g.position)
    curve.getTangentAt(Math.min(u + 0.001, 1), tmp)
    g.rotation.y = Math.atan2(-tmp.z, tmp.x)
    g.rotation.z = Math.sin(t * 0.9) * 0.03
    g.position.y = -0.2 + waveY(g.position.x, g.position.z, t)
    const s = u > 0.86 ? (1 - u) / 0.14 : u < 0.04 ? u / 0.04 : 1
    g.scale.setScalar(Math.max(0.001, s))
  })
  return (
    <group ref={ref}>
      <VoxModel model={model} size={0.17} position={[0, -0.6, 0]} glow={1.6} />
      {labels && (
        <Html position={[0, 12, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <Label innerRef={label} title={`${release.projectName} shipping`} sub={release.version} to={href.release(release.slug, release.n)} live />
        </Html>
      )}
    </group>
  )
}

function Lighthouse({ pos }: { pos: V3 }) {
  const beam = useRef<THREE.Group>(null)
  const model = useMemo(() => lighthouseModel(), [])
  const S = 0.25
  const lampY = model.lampY * S
  useFrame(({ clock }) => {
    if (beam.current) beam.current.rotation.y = clock.elapsedTime * 0.55
  })
  return (
    <group position={pos}>
      <VoxModel model={model} size={S} glow={7} />
      <pointLight position={[0, lampY, 0]} color="#7deeff" intensity={45} distance={38} decay={1.5} />
      <group ref={beam} position={[0, lampY, 0]}>
        {[0, Math.PI].map((r) => (
          <mesh key={r} rotation={[0, r, Math.PI / 2 + 0.04]} position={[Math.cos(r) * 13, 0, -Math.sin(r) * 13]}>
            <coneGeometry args={[3.4, 26, 48, 12, true]} />
            <BeamMaterial />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// A soft light beam: brightest at the lamp, fading along its length and at
// its silhouette, so the cone never shows a hard edge.
const BEAM_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  float along = pow(vUv.y, 1.8);
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
  gl_FragColor = vec4(uColor * uOpacity * along * edge, 1.0);
}`
function BeamMaterial() {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color('#8cf2ff') }, uOpacity: { value: 0.28 } }), [])
  return (
    <shaderMaterial
      vertexShader={BEAM_VERT}
      fragmentShader={BEAM_FRAG}
      uniforms={uniforms}
      transparent
      side={THREE.DoubleSide}
      depthWrite={false}
      blending={THREE.AdditiveBlending}
      toneMapped={false}
    />
  )
}

// Coins rising from a tipped ship.
function Coins({ origin, count = 4 }: { origin: V3; count?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => i / count), [count])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    seeds.forEach((s, i) => {
      const m = refs.current[i]
      if (!m) return
      const u = (t * 0.22 + s) % 1
      m.position.set(origin[0] + Math.sin((u + s) * 6) * 0.5, origin[1] + 3 + u * 6, origin[2] + Math.cos((u + s) * 5) * 0.5)
      m.rotation.y = t * 3 + i
      const k = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1
      m.scale.setScalar(Math.max(0.001, k * 0.42))
    })
  })
  return (
    <>
      {seeds.map((_, i) => (
        <mesh key={i} ref={(el) => void (refs.current[i] = el)} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.16, 18]} />
          <meshStandardMaterial color="#1be1ff" emissive="#1be1ff" emissiveIntensity={1.6} metalness={0.6} roughness={0.25} />
        </mesh>
      ))}
    </>
  )
}

// Where a ray from the island's middle meets the water.
function shore(angle: number): V3 {
  const dx = Math.cos(angle)
  const dz = Math.sin(angle)
  let r = 2
  while (r < 18 && groundY(dx * r, dz * r) >= 0) r += 0.25
  return [dx * (r - 1.6), 0, dz * (r - 1.6)]
}

function useHarborLayout() {
  return useMemo(() => {
    // Piers on the side that faces the camera.
    const angles = [0.15, 0.85, 1.55, -0.6]
    const piers = angles.map((a) => {
      const s = shore(a)
      return { start: s, angle: a, len: 34 }
    })
    const moorings: Mooring[] = piers.map((p) => {
      const dx = Math.cos(p.angle)
      const dz = Math.sin(p.angle)
      const L = p.len * 0.25
      return { pos: [p.start[0] + dx * (L - 2.5) - dz * 2.6, -0.1, p.start[2] + dz * (L - 2.5) + dx * 2.6], rot: Math.atan2(-dz, dx) }
    })
    moorings.push({ pos: [24, -0.1, 4], rot: 0.6 }, { pos: [6, -0.1, 24], rot: -1.2 })
    const hill: V3 = [HILL.i * ISLE, groundY(HILL.i * ISLE, HILL.k * ISLE), HILL.k * ISLE]
    return { piers, moorings, hill }
  }, [])
}

// Slow camera drift plus mouse parallax; never captures scroll or drag.
function Rig() {
  const { camera, pointer, size } = useThree()
  const want = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => lookFor(size.width / size.height), [size.width, size.height])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const ang = Math.sin(t * 0.05) * 0.08
    want.set(CAM.x * Math.cos(ang) - CAM.z * Math.sin(ang) + pointer.x * 2, CAM.y + pointer.y * 1.2, CAM.x * Math.sin(ang) + CAM.z * Math.cos(ang))
    camera.position.lerp(want, 1 - Math.exp(-dt * 2))
    camera.lookAt(look)
  })
  return null
}

function Scene({ projects, latest, labels, hq }: { projects: Project[]; latest?: Release; labels: boolean; hq: boolean }) {
  const island = useMemo(() => islandModel(), [])
  const cottage = useMemo(() => cottageModel(), [])
  const { piers, moorings, hill } = useHarborLayout()
  const pierModels = useMemo(() => piers.map((p) => pierModel(p.len)), [piers])
  const cargo = useMemo(() => [cargoModel(1), cargoModel(2)], [])
  const moored = projects.filter((p) => p.slug !== latest?.slug).slice(0, moorings.length)
  const sunLight = useMemo(() => SUN_DIR.clone().multiplyScalar(70), [])
  return (
    <>
      <fogExp2 attach="fog" args={['#000000', 0.0105]} />
      <SkyDome />
      <Environment resolution={256} frames={1}>
        <SkyDome boost={0.3} />
      </Environment>
      <Stars radius={180} depth={60} count={1400} factor={3} saturation={0} fade speed={0.3} />

      <hemisphereLight args={['#e6ebf2', '#0a0a0a', 0.95]} />
      <directionalLight
        position={sunLight}
        intensity={3.4}
        color="#ffffff"
        castShadow
        shadow-mapSize={hq ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-far={200}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[60, 40, 70]} intensity={1.9} color="#eef2f8" />
      <directionalLight position={[-70, 25, -40]} intensity={1.4} color="#5fe9ff" />

      <Water />
      <group scale={ISLE}>
        <Solid voxels={island.solid} />
      </group>
      <Lighthouse pos={hill} />
      <VoxModel model={cottage} size={0.25} position={[hill[0] + 5.2, groundY(hill[0] + 5.2, hill[2] + 1) - 0.1, hill[2] + 1]} rotation={[0, -0.75, 0]} />
      {piers.map((p, i) => (
        <VoxModel key={i} model={pierModels[i]} size={0.25} position={[p.start[0], 0.55, p.start[2]]} rotation={[0, Math.atan2(-Math.sin(p.angle), Math.cos(p.angle)), 0]} glow={6} />
      ))}
      <VoxModel model={cargo[0]} size={0.25} position={[piers[0].start[0] - 0.6, groundY(piers[0].start[0] - 0.6, piers[0].start[2] - 1.5) - 0.1, piers[0].start[2] - 1.5]} rotation={[0, 0.4, 0]} />
      <VoxModel model={cargo[1]} size={0.25} position={[piers[1].start[0] - 1.2, groundY(piers[1].start[0] - 1.2, piers[1].start[2] + 0.4), piers[1].start[2] + 0.4]} rotation={[0, -0.9, 0]} />

      {moored.map((p, i) => (
        <group key={p.slug}>
          <Boat project={p} at={moorings[i]} labels={labels} lift={(i % 3) * 2.2} />
          {p.tips > 0 && <Coins origin={moorings[i].pos} />}
        </group>
      ))}
      {latest && <Flagship release={latest} from={moorings[0].pos} labels={labels} />}

      <Sparkles count={70} scale={[46, 12, 46]} position={[2, 6, 2]} size={2.4} speed={0.25} opacity={0.75} color="#7deeff" noise={0.6} />
      <Rig />
    </>
  )
}

function Effects({ hq }: { hq: boolean }) {
  void hq
  const passes: ReactElement[] = []
  passes.push(
    <Bloom key="bloom" mipmapBlur intensity={0.85} luminanceThreshold={0.95} luminanceSmoothing={0.2} radius={0.6} />,
    <ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />,
    <Vignette key="vig" offset={0.22} darkness={0.62} />,
  )
  return <EffectComposer multisampling={0}>{passes}</EffectComposer>
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function highQuality() {
  const q = new URLSearchParams(location.search).get('quality')
  if (q === 'low' || q === 'high') return q === 'high'
  const small = window.matchMedia('(max-width: 768px)').matches
  const cores = navigator.hardwareConcurrency ?? 8
  return !small && cores > 4
}

// Harbor is the hero's 3D backdrop. It pauses when scrolled out of view.
export default function Harbor({ projects, latest, eventSource }: { projects: Project[]; latest?: Release; eventSource?: React.RefObject<HTMLElement | null> }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [ok] = useState(webglAvailable)
  const [hq] = useState(highQuality)
  const [labels, setLabels] = useState(false)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.02 })
    io.observe(el)
    const t = setTimeout(() => setLabels(true), 900)
    return () => {
      io.disconnect()
      clearTimeout(t)
    }
  }, [])
  if (!ok) return null
  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        shadows
        flat
        eventSource={eventSource as React.RefObject<HTMLElement>}
        eventPrefix="client"
        dpr={hq ? [1, 1.75] : [1, 1.25]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: CAM.toArray(), fov: 30, near: 1, far: 700 }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      >
        <Scene projects={projects} latest={latest} labels={labels} hq={hq} />
        <Effects hq={hq} />
      </Canvas>
    </div>
  )
}
