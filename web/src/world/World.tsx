import { Environment, Html, Sparkles, Stars } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { gnot } from '../lib/format'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'
import { BeamMaterial, MOON_DIR, Moon, SkyDome, Water, waveY } from './atmosphere'
import { drawFeed, drawSign, drawStreaks, useBoard } from './boards'
import { Model, preloadKits } from './kit'
import { type V3, VoxModel, hash2, lighthouseModel, mascotModel } from './voxel'

// ---------------------------------------------------------------------------
// Shiplog harbor: a night port town built from live chain data. Each project
// runs a shipyard with its mascot out front; the latest release launches down
// the slipway; tips flow from the realm vault to the builders; Shipbot runs
// the realm factory. The camera tours the town as the page scrolls.
//
// Coordinates: x runs along the quay, the sea is +z, the town is -z.
// ---------------------------------------------------------------------------

const QY = 1.3 // quay height
const YARD_X = [-27, -13, 1, 15]
const YARD_BUILDINGS: { name: string; h: number }[] = [
  { name: 'building-a', h: 1.47 },
  { name: 'building-c', h: 1.25 },
  { name: 'building-e', h: 1.65 },
  { name: 'building-g', h: 1.28 },
]
const SLIP = { x: -46, z0: -14, z1: 12, y0: QY, y1: -1.8 }
const LIGHTHOUSE: V3 = [-70, 0, 14]
const TOWER: V3 = [-17, QY, -34]
const BOARD: V3 = [4, QY, -29]
const VAULT: V3 = [35, QY, -12]
const FACTORY: V3 = [58, QY, -16]
const DEMO = ['harbor-dex', 'quill', 'beacon', 'tidal']

// ---------------------------------------------------------------------------
// Tour: one camera pose per section of the landing page. Elements with a
// data-stop attribute anchor them; the camera blends between the two stops
// around the middle of the screen.
// ---------------------------------------------------------------------------

type Pose = { pos: V3; look: V3; shift: number }
export const STOPS: Record<string, Pose> = {
  hero: { pos: [10, 27, 70], look: [-8, 5, -14], shift: 0.2 },
  ship: { pos: [-24, 12, 30], look: [-46, 6, -3], shift: 0.24 },
  streaks: { pos: [6, 31, 4], look: [-13, 13, -33], shift: 0.24 },
  backing: { pos: [58, 16, 24], look: [33, 6, -9], shift: 0.24 },
  realms: { pos: [84, 19, 22], look: [57, 5, -9], shift: 0.24 },
  end: { pos: [6, 88, 126], look: [0, 0, -16], shift: 0 },
}

const focus = new THREE.Vector3(...STOPS.hero.look)
const pointer = { x: 0, y: 0 }

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

function Rig() {
  const { camera, size } = useThree()
  const anchors = useRef<{ el: HTMLElement; pose: Pose }[]>([])
  const frame = useRef(0)
  const want = useMemo(() => ({ pos: new THREE.Vector3(...STOPS.hero.pos), look: new THREE.Vector3(...STOPS.hero.look) }), [])
  const cur = useMemo(() => ({ look: focus, shift: STOPS.hero.shift }), [])
  const a = useMemo(() => new THREE.Vector3(), [])
  const b = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useFrame(({ clock }, dt) => {
    if (frame.current++ % 30 === 0)
      anchors.current = [...document.querySelectorAll<HTMLElement>('[data-stop]')].flatMap((el) => {
        const pose = STOPS[el.dataset.stop ?? '']
        return pose ? [{ el, pose }] : []
      })
    const list = anchors.current
    const vh = window.innerHeight
    let p0 = STOPS.hero
    let p1 = STOPS.hero
    let t = 0
    if (list.length) {
      const cs = list.map(({ el }) => {
        const r = el.getBoundingClientRect()
        return r.top + Math.min(r.height, vh) / 2 - vh / 2
      })
      if (cs[0] >= 0) p0 = p1 = list[0].pose
      else if (cs[cs.length - 1] <= 0) p0 = p1 = list[list.length - 1].pose
      else {
        const i = cs.findIndex((c, j) => c <= 0 && cs[j + 1] > 0)
        p0 = list[i].pose
        p1 = list[i + 1].pose
        // Hold at each stop for a moment, then glide.
        t = smoother(THREE.MathUtils.clamp((-cs[i] / (cs[i + 1] - cs[i]) - 0.12) / 0.76, 0, 1))
      }
    }
    want.pos.copy(a.set(...p0.pos).lerp(b.set(...p1.pos), t))
    want.look.copy(a.set(...p0.look).lerp(b.set(...p1.look), t))
    // Rise a little between stops, like a drone hopping across town.
    want.pos.y += Math.sin(Math.PI * t) * 10
    let shift = THREE.MathUtils.lerp(p0.shift, p1.shift, t)

    const aspect = size.width / size.height
    const k = THREE.MathUtils.clamp((aspect - 0.9) / 0.8, 0, 1)
    shift *= k
    if (aspect < 1) want.pos.sub(want.look).multiplyScalar(1 + (1 - aspect) * 1.15).add(want.look)

    // Idle drift and a touch of mouse parallax.
    const time = clock.elapsedTime
    right.subVectors(want.look, want.pos).cross(camera.up).normalize()
    want.pos.addScaledVector(right, Math.sin(time * 0.11) * 2.2 + pointer.x * 1.6)
    want.pos.y += Math.sin(time * 0.17) * 0.8 - pointer.y * 0.9

    const damp = 1 - Math.exp(-Math.min(dt, 0.05) * 3.2)
    camera.position.lerp(want.pos, damp)
    cur.look.lerp(want.look, damp)
    cur.shift += (shift - cur.shift) * damp
    camera.lookAt(cur.look)
    // Wide screens: the subject sits right of the copy. Tall ones: above it.
    const lift = (1 - k) * 0.16
    const cam = camera as THREE.PerspectiveCamera
    cam.setViewOffset(size.width, size.height, -cur.shift * size.width, lift * size.height, size.width, size.height)
  })
  return null
}

// ---------------------------------------------------------------------------
// Labels: small HTML tags pinned to things in the world.
// ---------------------------------------------------------------------------

function useLabel(anchor: React.RefObject<THREE.Object3D | null>, lift: number, maxDist: number) {
  const label = useRef<HTMLDivElement>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    const a = anchor.current
    const el = label.current
    if (!a || !el) return
    a.getWorldPosition(v)
    v.y += lift
    const dist = v.distanceTo(camera.position)
    v.project(camera)
    const wide = size.width > size.height
    const show = wide && dist < maxDist && v.z < 1 && v.x > -0.12 && v.x < 0.94 && v.y < 0.82 && v.y > -0.75
    const o = show ? '1' : '0'
    if (el.style.opacity !== o) {
      el.style.opacity = o
      el.style.pointerEvents = show ? 'auto' : 'none'
    }
  })
  return label
}

function Tag({ anchor, lift, title, sub, to, live, maxDist = 150 }: { anchor: React.RefObject<THREE.Object3D | null>; lift: number; title: string; sub: string; to: string; live?: boolean; maxDist?: number }) {
  const label = useLabel(anchor, lift, maxDist)
  return (
    <Html position={[0, lift, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={label} className="opacity-0 transition-opacity duration-300">
        <a
          href={to}
          className="flex -translate-x-1/2 -translate-y-full items-center gap-2 rounded-[4px] border border-white/15 bg-ink-950/80 px-2.5 py-1.5 whitespace-nowrap shadow-xl backdrop-blur transition hover:border-brand-400/60"
        >
          <span className={`size-1.5 rounded-[1px] ${live ? 'animate-pulse bg-brand-400' : 'bg-white/60'}`} />
          <span className="text-[12px] font-semibold text-ink-100">{title}</span>
          <span className="font-mono text-[10.5px] text-brand-300">{sub}</span>
        </a>
      </div>
    </Html>
  )
}

// ---------------------------------------------------------------------------
// Ground, quay and street lamps
// ---------------------------------------------------------------------------

function useGridTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#0d0e10'
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = 'rgba(120,230,255,0.07)'
    ctx.fillRect(0, 0, 128, 2)
    ctx.fillRect(0, 0, 2, 128)
    ctx.fillStyle = 'rgba(255,255,255,0.025)'
    ctx.fillRect(0, 63, 128, 1)
    ctx.fillRect(63, 0, 1, 128)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])
}

function Ground() {
  const grid = useGridTexture()
  const top = useMemo(() => {
    const t = grid.clone()
    t.repeat.set(280 / 8, 180 / 8)
    t.needsUpdate = true
    return t
  }, [grid])
  const plaza = useMemo(() => {
    const t = grid.clone()
    t.repeat.set(32 / 2, 16 / 2)
    t.needsUpdate = true
    return t
  }, [grid])
  return (
    <>
      <mesh position={[0, QY - 3, -90]} receiveShadow>
        <boxGeometry args={[280, 6, 180]} />
        <meshStandardMaterial map={top} roughness={0.95} metalness={0} />
      </mesh>
      {/* The quay's lit edge. */}
      <mesh position={[0, QY + 0.05, -0.12]}>
        <boxGeometry args={[280, 0.1, 0.16]} />
        <meshBasicMaterial color={[0.25, 1.7, 2.1]} toneMapped={false} />
      </mesh>
      {/* Harbor road and the plaza. */}
      <mesh position={[0, QY + 0.01, -19]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 5]} />
        <meshStandardMaterial color="#050506" roughness={1} />
      </mesh>
      <Dashes />
      <mesh position={[BOARD[0] - 10, QY + 0.02, -31]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 16]} />
        <meshStandardMaterial map={plaza} color="#5d636b" roughness={0.9} />
      </mesh>
    </>
  )
}

function Dashes() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const xs = useMemo(() => Array.from({ length: 50 }, (_, i) => -98 + i * 4), [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    xs.forEach((x, i) => ref.current?.setMatrixAt(i, m.makeTranslation(x, QY + 0.03, -19)))
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true
  }, [xs])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, xs.length]}>
      <boxGeometry args={[1.6, 0.02, 0.14]} />
      <meshBasicMaterial color={[0.35, 0.4, 0.45]} toneMapped={false} />
    </instancedMesh>
  )
}

function Lamps({ spots }: { spots: [number, number][] }) {
  const posts = useRef<THREE.InstancedMesh>(null)
  const heads = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = new THREE.Matrix4()
    spots.forEach(([x, z], i) => {
      posts.current?.setMatrixAt(i, m.makeTranslation(x, QY + 1.6, z))
      heads.current?.setMatrixAt(i, m.makeTranslation(x, QY + 3.3, z))
    })
    if (posts.current) posts.current.instanceMatrix.needsUpdate = true
    if (heads.current) heads.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <>
      <instancedMesh ref={posts} args={[undefined, undefined, spots.length]} castShadow>
        <boxGeometry args={[0.16, 3.2, 0.16]} />
        <meshStandardMaterial color="#1b1b1f" roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, spots.length]}>
        <boxGeometry args={[0.42, 0.22, 0.42]} />
        <meshBasicMaterial color={[1.4, 2.6, 3]} toneMapped={false} />
      </instancedMesh>
    </>
  )
}

// ---------------------------------------------------------------------------
// Mascots
// ---------------------------------------------------------------------------

function useMascot(seed: string) {
  return useMemo(() => mascotModel(seed), [seed])
}

function IdleMascot({ seed, size = 0.42, phase = 0, ...rest }: { seed: string; size?: number; phase?: number } & React.ComponentProps<'group'>) {
  const ref = useRef<THREE.Group>(null)
  const model = useMascot(seed)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime + phase
    // A hop every few seconds, a look around in between.
    const hop = t % 4.5
    g.position.y = hop < 0.5 ? Math.sin((hop / 0.5) * Math.PI) * 0.9 : Math.abs(Math.sin(t * 2.2)) * 0.06
    g.rotation.y = Math.sin(t * 0.6) * 0.35
  })
  return (
    <group {...rest}>
      <group ref={ref}>
        <VoxModel model={model} size={size} position={[0, size / 2, 0]} glow={3} lit />
      </group>
    </group>
  )
}

function Walker({ seed, a, b, speed = 1.6, phase = 0, size = 0.36 }: { seed: string; a: [number, number]; b: [number, number]; speed?: number; phase?: number; size?: number }) {
  const ref = useRef<THREE.Group>(null)
  const model = useMascot(seed)
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const time = clock.elapsedTime
    const m = (time * speed + phase * len * 2) % (len * 2)
    const fwd = m < len
    const s = fwd ? m / len : 2 - m / len
    const dx = (b[0] - a[0]) * (fwd ? 1 : -1)
    const dz = (b[1] - a[1]) * (fwd ? 1 : -1)
    g.position.set(a[0] + (b[0] - a[0]) * s, QY + Math.abs(Math.sin(time * 8 + phase)) * 0.22, a[1] + (b[1] - a[1]) * s)
    g.rotation.y = Math.atan2(dx, dz)
    g.rotation.z = Math.sin(time * 8 + phase) * 0.07
  })
  return (
    <group ref={ref}>
      <VoxModel model={model} size={size} position={[0, size / 2, 0]} glow={3} lit />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Shipyards: building, name sign, mascot, pier, a moored ship and a crane
// that loads release crates.
// ---------------------------------------------------------------------------

function Bob({ children, at, amp = 1, rot = 0 }: { children: React.ReactNode; at: V3; amp?: number; rot?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    g.position.y = at[1] + waveY(at[0], at[2], t) * amp
    g.rotation.z = Math.sin(t * 1.1 + at[0]) * 0.03 * amp
    g.rotation.x = Math.cos(t * 0.8 + at[2]) * 0.025 * amp
  })
  return (
    <group ref={ref} position={at} rotation-y={rot}>
      {children}
    </group>
  )
}

function Sign({ title, sub, w, h, ...rest }: { title: string; sub: string; w: number; h: number } & React.ComponentProps<'group'>) {
  const tex = useBoard(512, Math.round((512 * h) / w), drawSign(title, sub), [title, sub])
  return (
    <group {...rest}>
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[w + 0.2, h + 0.2, 0.12]} />
        <meshStandardMaterial color="#0b0b0d" />
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} color={[1.35, 1.35, 1.35]} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Crane({ pivot, a, b, phase }: { pivot: V3; a: [number, number, number]; b: [number, number, number]; phase: number }) {
  const slew = useRef<THREE.Group>(null)
  const trolley = useRef<THREE.Group>(null)
  const cable = useRef<THREE.Mesh>(null)
  const load = useRef<THREE.Group>(null)
  const H = 15
  const ang = (x: number, z: number) => Math.atan2(-(z - pivot[2]), x - pivot[0])
  const ra = Math.hypot(a[0] - pivot[0], a[2] - pivot[2])
  const rb = Math.hypot(b[0] - pivot[0], b[2] - pivot[2])
  const aa = ang(a[0], a[2])
  let ab = ang(b[0], b[2])
  if (ab - aa > Math.PI) ab -= Math.PI * 2
  if (aa - ab > Math.PI) ab += Math.PI * 2
  useFrame(({ clock }) => {
    const T = 14
    const t = (clock.elapsedTime + phase) % T
    const ease = (u: number) => smoother(THREE.MathUtils.clamp(u, 0, 1))
    let rot: number
    let r: number
    let drop: number // 0 = hook up at the jib, 1 = at the target
    let carry: boolean
    if (t < 2) [rot, r, drop, carry] = [aa, ra, ease(t / 2), false]
    else if (t < 3.2) [rot, r, drop, carry] = [aa, ra, 1 - ease((t - 2) / 1.2), true]
    else if (t < 7) [rot, r, drop, carry] = [aa + (ab - aa) * ease((t - 3.2) / 3.8), ra + (rb - ra) * ease((t - 3.2) / 3.8), 0, true]
    else if (t < 9) [rot, r, drop, carry] = [ab, rb, ease((t - 7) / 2), true]
    else if (t < 10.5) [rot, r, drop, carry] = [ab, rb, 1 - ease((t - 9) / 1.5), false]
    else [rot, r, drop, carry] = [ab + (aa - ab) * ease((t - 10.5) / 3.5), rb + (ra - rb) * ease((t - 10.5) / 3.5), 0, false]
    const targetY = t < 5 ? a[1] : b[1]
    const len = 1.2 + (H - 1.4 - (targetY - pivot[1]) - 1.2) * drop
    if (slew.current) slew.current.rotation.y = rot
    if (trolley.current) trolley.current.position.x = r
    if (cable.current) {
      cable.current.scale.y = len
      cable.current.position.y = -len / 2
    }
    if (load.current) {
      load.current.position.y = -len - 0.5
      load.current.visible = carry
    }
  })
  const tie = Math.hypot(13, 3.6)
  return (
    <group position={pivot}>
      <mesh position={[0, H / 2, 0]} castShadow>
        <boxGeometry args={[0.9, H, 0.9]} />
        <meshStandardMaterial color="#2a2b30" roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[2.4, 0.6, 2.4]} />
        <meshStandardMaterial color="#1a1a1e" />
      </mesh>
      <group ref={slew} position={[0, H, 0]}>
        <mesh position={[6.2, 0, 0]} castShadow>
          <boxGeometry args={[13.5, 0.55, 0.7]} />
          <meshStandardMaterial color="#d8d9de" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[-3, 0, 0]} castShadow>
          <boxGeometry args={[5, 0.6, 0.9]} />
          <meshStandardMaterial color="#2a2b30" />
        </mesh>
        <mesh position={[-4.6, -0.5, 0]} castShadow>
          <boxGeometry args={[1.6, 1.4, 1.4]} />
          <meshStandardMaterial color="#141417" />
        </mesh>
        <mesh position={[0.6, -0.9, 0.7]} castShadow>
          <boxGeometry args={[1.3, 1.1, 1]} />
          <meshStandardMaterial color="#1b1c20" emissive="#1be1ff" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, 1.8, 0]}>
          <boxGeometry args={[0.5, 3.6, 0.5]} />
          <meshStandardMaterial color="#2a2b30" />
        </mesh>
        <mesh position={[6.5, 1.8, 0]} rotation={[0, 0, -Math.atan2(3.6, 13)]}>
          <boxGeometry args={[tie, 0.06, 0.06]} />
          <meshBasicMaterial color="#6a6d75" />
        </mesh>
        <mesh position={[12.9, 0.45, 0]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshBasicMaterial color={[3, 3, 3]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 3.75, 0]}>
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshBasicMaterial color={[0.3, 2.6, 3.2]} toneMapped={false} />
        </mesh>
        <group ref={trolley} position={[ra, -0.3, 0]}>
          <mesh>
            <boxGeometry args={[0.8, 0.3, 0.8]} />
            <meshStandardMaterial color="#111" />
          </mesh>
          <mesh ref={cable}>
            <boxGeometry args={[0.05, 1, 0.05]} />
            <meshBasicMaterial color="#8a8d95" />
          </mesh>
          <group ref={load}>
            <mesh castShadow>
              <boxGeometry args={[1.5, 1, 1.5]} />
              <meshStandardMaterial color="#2c2d33" emissive="#1be1ff" emissiveIntensity={0.18} />
            </mesh>
            <mesh position={[0, 0, 0.76]}>
              <planeGeometry args={[1.1, 0.16]} />
              <meshBasicMaterial color={[0.3, 2.4, 3]} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

function Crates({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <Model kit="pirate" name="crate" />
      <Model kit="pirate" name="crate" position={[1.15, 0, 0.2]} rotation-y={0.3} />
      <Model kit="pirate" name="crate-bottles" position={[0.5, 0.77, 0.1]} rotation-y={-0.2} />
      <Model kit="pirate" name="barrel" position={[-1.3, 0, 0.6]} scale={0.8} />
    </group>
  )
}

function Shipyard({ seed, project, x, i, labels }: { seed: string; project?: Project; x: number; i: number; labels: boolean }) {
  const b = YARD_BUILDINGS[i % YARD_BUILDINGS.length]
  const mascot = useRef<THREE.Group>(null)
  const ship = ['ship-small', 'ship-medium', 'ship-small', 'ship-medium'][i % 4]
  const roof = QY + b.h * 5
  return (
    <group>
      <Model kit="industrial" name={b.name} position={[x, QY, -11.5]} scale={5} />
      <Sign title={project?.name ?? 'Your project'} sub={project ? (project.latest?.version ?? 'new') : 'register to claim'} w={7} h={1.6} position={[x, roof + 1.4, -9.2]} />
      {[-2.8, 2.8].map((o) => (
        <mesh key={o} position={[x + o, roof + 0.3, -9.25]}>
          <boxGeometry args={[0.14, 1.0, 0.14]} />
          <meshStandardMaterial color="#141417" />
        </mesh>
      ))}
      <group ref={mascot} position={[x - 3.4, QY, -4.4]} rotation-y={0.25}>
        <IdleMascot seed={seed} phase={i * 1.3} />
        {labels && project && <Tag anchor={mascot} lift={5.4} title={project.name} sub={project.latest?.version ?? 'new'} to={href.project(project.slug)} />}
      </group>
      {[0, 1, 2, 3, 4].map((k) => (
        <Model key={k} kit="pirate" name="structure-platform-dock" position={[x + 3, -0.02, 1.25 + k * 2.5]} shadow={false} />
      ))}
      <Bob at={[x + 7.6, -1.1, 7.5]} rot={Math.PI}>
        <Model kit="pirate" name={ship} scale={0.85} />
      </Bob>
      <Crates at={[x + 0.8, QY, -4.8]} />
      <Crane pivot={[x + 5.2, QY, -2.8]} a={[x + 0.8, QY + 1.4, -4.8]} b={[x + 7.6, QY + 2.2, 7]} phase={i * 3.1} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// The slipway: the latest release slides into the water and sails out.
// ---------------------------------------------------------------------------

function Slipway({ release, seed, labels }: { release?: Release; seed: string; labels: boolean }) {
  const ship = useRef<THREE.Group>(null)
  const splash = useRef<THREE.Mesh>(null)
  const run = SLIP.z1 - SLIP.z0
  const drop = SLIP.y0 - SLIP.y1
  const slope = Math.atan2(drop, run)
  const len = Math.hypot(run, drop)
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(SLIP.x, -1, SLIP.z1 + 3),
        new THREE.Vector3(SLIP.x + 2, -1, SLIP.z1 + 14),
        new THREE.Vector3(SLIP.x + 12, -1, SLIP.z1 + 34),
        new THREE.Vector3(SLIP.x + 30, -1, SLIP.z1 + 60),
        new THREE.Vector3(SLIP.x + 48, -1, SLIP.z1 + 92),
      ]),
    [],
  )
  const tan = useMemo(() => new THREE.Vector3(), [])
  const title = release ? release.projectName : seed
  const version = release?.version ?? 'v1.0.0'
  useFrame(({ clock }) => {
    const g = ship.current
    if (!g) return
    const T = 32
    const t = clock.elapsedTime % T
    const topZ = SLIP.z0 + 7
    const endZ = SLIP.z1 + 3
    const onRamp = (z: number) => SLIP.y0 - ((z - SLIP.z0) / run) * drop
    let s = 1
    if (t < 11) {
      // On the cradle, growing into view, then waiting for the launch.
      s = smoother(Math.min(1, t / 1.6))
      g.position.set(SLIP.x, onRamp(topZ) - 0.2, topZ)
      g.rotation.set(slope, 0, 0)
    } else if (t < 15) {
      const u = ((t - 11) / 4) ** 2
      const z = topZ + (endZ - topZ) * u
      g.position.set(SLIP.x, Math.max(-1, onRamp(z) - 0.2), z)
      g.rotation.set(slope * (1 - Math.max(0, (u - 0.8) / 0.2)), 0, 0)
    } else {
      const u = Math.min(1, (t - 15) / 15)
      curve.getPointAt(u, g.position)
      curve.getTangentAt(Math.min(0.999, u + 0.001), tan)
      g.position.y = -1 + waveY(g.position.x, g.position.z, clock.elapsedTime) * 1.2
      g.rotation.set(Math.cos(clock.elapsedTime) * 0.02, Math.atan2(tan.x, tan.z), Math.sin(clock.elapsedTime * 0.9) * 0.03)
      if (t > 29.5) s = Math.max(0.001, 1 - (t - 29.5) / 2.5)
    }
    g.scale.setScalar(s)
    const sp = splash.current
    if (sp) {
      const u = (t - 14.6) / 2.4
      sp.visible = u > 0 && u < 1
      sp.scale.setScalar(1 + u * 9)
      ;(sp.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8
    }
  })
  return (
    <group>
      {/* The ramp and its rails. */}
      <mesh position={[SLIP.x, (SLIP.y0 + SLIP.y1) / 2 - 0.6, (SLIP.z0 + SLIP.z1) / 2]} rotation={[slope, 0, 0]} receiveShadow>
        <boxGeometry args={[8, 1.2, len]} />
        <meshStandardMaterial color="#18191c" roughness={0.9} />
      </mesh>
      {[-2.2, 2.2].map((o) => (
        <mesh key={o} position={[SLIP.x + o, (SLIP.y0 + SLIP.y1) / 2 + 0.06, (SLIP.z0 + SLIP.z1) / 2]} rotation={[slope, 0, 0]}>
          <boxGeometry args={[0.18, 0.12, len]} />
          <meshBasicMaterial color={[0.3, 2.2, 2.8]} toneMapped={false} />
        </mesh>
      ))}
      {/* The launch gantry, its sign and two floodlights. */}
      {[-6.5, 6.5].map((o) => (
        <mesh key={o} position={[SLIP.x + o, QY + 8, -5]} castShadow>
          <boxGeometry args={[0.9, 16, 0.9]} />
          <meshStandardMaterial color="#d8d9de" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      <mesh position={[SLIP.x, QY + 16.3, -5]} castShadow>
        <boxGeometry args={[14.8, 0.9, 1.2]} />
        <meshStandardMaterial color="#2a2b30" />
      </mesh>
      <Sign title="Now shipping" sub={`${title} ${version}`} w={11} h={2.6} position={[SLIP.x, QY + 18.6, -4.9]} />
      {[-4, 4].map((o) => (
        <mesh key={o} position={[SLIP.x + o, QY + 9, -1.5]} rotation={[-0.42, 0, 0]}>
          <coneGeometry args={[3.2, 15, 40, 1, true]} />
          <BeamMaterial color="#d9fbff" opacity={0.16} />
        </mesh>
      ))}
      <pointLight position={[SLIP.x, QY + 14, 2]} color="#e8fdff" intensity={120} distance={40} decay={1.6} />
      <group ref={ship}>
        <Model kit="pirate" name="ship-large" position={[0, 0, 0]} />
        <IdleMascot seed={release?.slug ?? seed} size={0.2} position={[0, 2.35, -1.5]} phase={0.7} />
        {labels && release && <Tag anchor={ship} lift={11} title={`${release.projectName} shipping`} sub={release.version} to={href.release(release.slug, release.n)} live />}
      </group>
      <mesh ref={splash} position={[SLIP.x, -0.2, SLIP.z1 + 3]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.9, 1, 64]} />
        <meshBasicMaterial color={[1.5, 2.6, 3]} transparent opacity={0.8} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Lighthouse on the point
// ---------------------------------------------------------------------------

function Lighthouse() {
  const beam = useRef<THREE.Group>(null)
  const model = useMemo(() => lighthouseModel(), [])
  const S = 0.25
  const lampY = model.lampY * S
  const base = 2.2
  useFrame(({ clock }) => {
    if (beam.current) beam.current.rotation.y = clock.elapsedTime * 0.5
  })
  return (
    <group position={LIGHTHOUSE}>
      <Model kit="pirate" name="rocks-a" scale={2.4} position={[0, -1.2, 0]} />
      <Model kit="pirate" name="rocks-b" scale={2.2} position={[5, -1.5, 4]} rotation-y={1.2} />
      <Model kit="pirate" name="rocks-c" scale={2.2} position={[-5, -1.5, 3]} rotation-y={2.4} />
      <VoxModel model={model} size={S} glow={7} position={[0, base, 0]} />
      <pointLight position={[0, base + lampY, 0]} color="#7deeff" intensity={60} distance={40} decay={1.5} />
      <group ref={beam} position={[0, base + lampY, 0]}>
        {[0, Math.PI].map((r) => (
          <mesh key={r} rotation={[0, r, Math.PI / 2 + 0.05]} position={[Math.cos(r) * 15, 0, -Math.sin(r) * 15]}>
            <coneGeometry args={[4, 30, 48, 12, true]} />
            <BeamMaterial />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Plaza: the streak tower and the live feed board
// ---------------------------------------------------------------------------

function Plaza({ feed, top, labels }: { feed: Release[]; top: Project[]; labels: boolean }) {
  const feedTex = useBoard(1280, 720, drawFeed(feed), [feed])
  const streakTex = useBoard(640, 1280, drawStreaks(top), [top])
  const crown = useRef<THREE.Mesh>(null)
  const tower = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const c = crown.current
    if (!c) return
    c.rotation.y = clock.elapsedTime * 0.8
    c.position.y = QY + 26.5 + Math.sin(clock.elapsedTime * 1.4) * 0.4
  })
  const best = top[0]
  return (
    <group>
      <group ref={tower} position={TOWER}>
        <Model kit="commercial" name="building-skyscraper-b" scale={5} />
        {labels && best && <Tag anchor={tower} lift={29} title={`${best.name} leads`} sub={`${best.streak}w streak`} to={href.leaderboard()} maxDist={90} />}
      </group>
      <mesh position={[TOWER[0], QY + 12.5, TOWER[2] + 3.47]}>
        <planeGeometry args={[6.2, 12.4]} />
        <meshBasicMaterial map={streakTex} color={[1.3, 1.3, 1.3]} toneMapped={false} />
      </mesh>
      <mesh ref={crown} position={[TOWER[0], QY + 26.5, TOWER[2]]}>
        <octahedronGeometry args={[1.6, 0]} />
        <meshBasicMaterial color={[0.4, 2.6, 3.2]} wireframe toneMapped={false} />
      </mesh>

      {/* The feed board on two legs, angled toward the harbor. */}
      <group position={BOARD} rotation-y={-0.18}>
        {[-6.8, 6.8].map((o) => (
          <mesh key={o} position={[o, 4, -0.4]} castShadow>
            <boxGeometry args={[0.6, 8, 0.6]} />
            <meshStandardMaterial color="#1b1b1f" />
          </mesh>
        ))}
        <mesh position={[0, 9.6, -0.45]} castShadow>
          <boxGeometry args={[16.6, 9.6, 0.6]} />
          <meshStandardMaterial color="#0b0b0d" />
        </mesh>
        <mesh position={[0, 9.6, -0.1]}>
          <planeGeometry args={[16, 9]} />
          <meshBasicMaterial map={feedTex} color={[1.3, 1.3, 1.3]} toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[BOARD[0] - 6, QY + 6, -20]} color="#7deeff" intensity={70} distance={34} decay={1.6} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// The vault: the realm that passes tips through, with coins flowing out.
// ---------------------------------------------------------------------------

const COIN = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 20).rotateX(Math.PI / 2)

function CoinFlow({ routes }: { routes: { from: V3; to: V3; h: number }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const per = 4
  const count = Math.max(1, routes.length * per)
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    routes.forEach((r, ri) => {
      for (let j = 0; j < per; j++) {
        const u = (t * 0.28 + j / per + ri * 0.17) % 1
        const w = 1 - u
        const mx = (r.from[0] + r.to[0]) / 2
        const mz = (r.from[2] + r.to[2]) / 2
        const my = Math.max(r.from[1], r.to[1]) + r.h
        p.set(w * w * r.from[0] + 2 * w * u * mx + u * u * r.to[0], w * w * r.from[1] + 2 * w * u * my + u * u * r.to[1], w * w * r.from[2] + 2 * w * u * mz + u * u * r.to[2])
        e.set(0, t * 4 + j, 0)
        const k = Math.min(1, Math.sin(Math.PI * u) * 3)
        s.setScalar(Math.max(0.001, k))
        mesh.setMatrixAt(ri * per + j, m.compose(p, q.setFromEuler(e), s))
      }
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  if (!routes.length) return null
  return (
    <instancedMesh ref={ref} args={[COIN, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial color="#1be1ff" emissive="#1be1ff" emissiveIntensity={0.9} metalness={0.6} roughness={0.25} />
    </instancedMesh>
  )
}

function Vault({ tips, labels }: { tips: number; labels: boolean }) {
  const coin = useRef<THREE.Group>(null)
  const anchor = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const c = coin.current
    if (!c) return
    c.rotation.y = clock.elapsedTime * 1.2
    c.position.y = QY + 11 + Math.sin(clock.elapsedTime * 1.3) * 0.35
  })
  return (
    <group>
      <Model kit="commercial" name="building-e" position={VAULT} scale={6} />
      <Sign title="Realm vault" sub={tips ? `${gnot(tips)} GNOT passed through · keeps 0` : 'tips pass straight through'} w={9} h={1.8} position={[VAULT[0], QY + 7, VAULT[2] + 3.4]} />
      <group ref={coin} position={[VAULT[0], QY + 11, VAULT[2]]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.4, 2.4, 0.5, 48]} />
          <meshStandardMaterial color="#0d1a1d" emissive="#1be1ff" emissiveIntensity={0.35} metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh>
          <torusGeometry args={[2.4, 0.16, 12, 64]} />
          <meshBasicMaterial color={[0.4, 2.6, 3.2]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.27]}>
          <torusGeometry args={[1.3, 0.12, 8, 6]} />
          <meshBasicMaterial color={[0.4, 2.6, 3.2]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.27]}>
          <torusGeometry args={[1.3, 0.12, 8, 6]} />
          <meshBasicMaterial color={[0.4, 2.6, 3.2]} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[VAULT[0], QY + 6.2, VAULT[2] - 3]} rotation={[0, 0, 0]}>
        <coneGeometry args={[2.2, 9, 32, 1, true]} />
        <BeamMaterial opacity={0.12} />
      </mesh>
      <pointLight position={[VAULT[0], QY + 9, VAULT[2] + 5]} color="#7deeff" intensity={60} distance={30} decay={1.6} />
      <group ref={anchor} position={[VAULT[0], QY + 9, VAULT[2]]}>
        {labels && <Tag anchor={anchor} lift={5.5} title="Realm vault" sub={`${gnot(tips)} GNOT tipped`} to={href.explore()} maxDist={90} />}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// The realm factory: Shipbot stamps crates as they ride to the pier.
// ---------------------------------------------------------------------------

function Factory({ seed, labels, project }: { seed: string; labels: boolean; project?: Project }) {
  const crates = useRef<THREE.InstancedMesh>(null)
  const puffs = useRef<THREE.InstancedMesh>(null)
  const arch = useRef<THREE.MeshBasicMaterial>(null)
  const bot = useRef<THREE.Group>(null)
  const N = 6
  const Z0 = FACTORY[2] + 6.6
  const Z1 = 9
  const X = FACTORY[0] - 2
  const STAMP = FACTORY[2] + 12
  const chimney: V3 = [FACTORY[0] + 7, QY + 10.6, FACTORY[2] - 6]
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    let near = 0
    const c = crates.current
    if (c) {
      for (let i = 0; i < N; i++) {
        const u = (t * 0.06 + i / N) % 1
        const z = Z0 + (Z1 - Z0) * u
        near = Math.max(near, 1 - Math.min(1, Math.abs(z - STAMP) / 0.9))
        const k = u > 0.93 ? (1 - u) / 0.07 : u < 0.04 ? u / 0.04 : 1
        c.setMatrixAt(i, m.compose(p.set(X, QY + 1.45, z), q, s.setScalar(Math.max(0.001, k))))
      }
      c.instanceMatrix.needsUpdate = true
    }
    if (arch.current) arch.current.color.setRGB(0.3 + near * 2, 1.6 + near * 1.4, 2 + near * 1.2)
    const pf = puffs.current
    if (pf) {
      for (let i = 0; i < 8; i++) {
        const u = (t * 0.12 + i / 8) % 1
        p.set(chimney[0] + Math.sin(u * 5 + i) * 0.6 + u * 3, chimney[1] + u * 9, chimney[2] + Math.cos(u * 4 + i) * 0.5 - u * 1.5)
        const k = Math.sin(Math.PI * u) * (0.9 + u * 2.2)
        pf.setMatrixAt(i, m.compose(p, q, s.setScalar(Math.max(0.001, k))))
      }
      pf.instanceMatrix.needsUpdate = true
    }
    if (bot.current) bot.current.rotation.y = -Math.PI / 2 + 0.5 + Math.sin(t * 1.3) * 0.35
  })
  return (
    <group>
      <Model kit="industrial" name="building-c" position={FACTORY} scale={6} />
      <Model kit="industrial" name="chimney-large" position={[chimney[0], QY, chimney[2]]} scale={6} />
      <Model kit="industrial" name="detail-tank-large" position={[FACTORY[0] - 10, QY, FACTORY[2] - 3]} scale={5} />
      <Model kit="industrial" name="water-tower" position={[FACTORY[0] + 10, QY, FACTORY[2] + 4]} scale={5} />
      <Sign title="Realm factory" sub="init() → Register → Ship" w={9} h={1.8} position={[FACTORY[0], QY + 9.6, FACTORY[2] + 6.6]} />
      {/* Conveyor to the pier, the stamping arch and the crates on it. */}
      <mesh position={[X, QY + 0.45, (Z0 + Z1) / 2]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.9, Z1 - Z0]} />
        <meshStandardMaterial color="#1d1e22" roughness={0.7} />
      </mesh>
      {[-1.12, 1.12].map((o) => (
        <mesh key={o} position={[X + o, QY + 0.92, (Z0 + Z1) / 2]}>
          <boxGeometry args={[0.08, 0.08, Z1 - Z0]} />
          <meshBasicMaterial color={[0.3, 2, 2.6]} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[X, QY + 2.6, STAMP]}>
        <torusGeometry args={[1.9, 0.14, 8, 4, Math.PI]} />
        <meshBasicMaterial ref={arch} color={[0.3, 1.6, 2]} toneMapped={false} />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => (
        <Model key={k} kit="pirate" name="structure-platform-dock" position={[X, -0.02, 1.25 + k * 2.5]} shadow={false} />
      ))}
      <instancedMesh ref={crates} args={[undefined, undefined, N]} castShadow frustumCulled={false}>
        <boxGeometry args={[1.2, 1, 1.2]} />
        <meshStandardMaterial color="#d6d8dd" emissive="#1be1ff" emissiveIntensity={0.12} roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={puffs} args={[undefined, undefined, 8]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#3a3c42" roughness={1} flatShading />
      </instancedMesh>
      <Bob at={[X + 5, -1.1, 8]} rot={Math.PI}>
        <Model kit="pirate" name="ship-medium" scale={0.85} />
      </Bob>
      <group ref={bot} position={[X - 3.2, QY, STAMP - 0.6]}>
        <IdleMascot seed={seed} size={0.4} phase={2} />
        {labels && <Tag anchor={bot} lift={5.2} title={project?.name ?? 'Shipbot'} sub="realm-verified" to={project ? href.project(project.slug) : href.explore()} maxDist={80} />}
      </group>
      <pointLight position={[X - 2, QY + 6, STAMP + 2]} color="#ffffff" intensity={45} distance={26} decay={1.6} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Skyline, containers, boats
// ---------------------------------------------------------------------------

const SKY_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n'].map((c) => `low-detail-building-${c}`)

function Skyline({ lite }: { lite: boolean }) {
  const items = useMemo(() => {
    const out: { name: string; kit: 'commercial' | 'industrial'; pos: V3; s: number; r: number; lit: boolean }[] = []
    // Back rows of towers.
    for (let i = 0; i < (lite ? 40 : 70); i++) {
      const r1 = hash2(i * 1.7, 3.3)
      const r2 = hash2(i * 2.9, 7.1)
      const r3 = hash2(i * 0.7, 1.9)
      const x = -130 + r1 * 260
      const z = -62 - r2 * 80
      const wide = r3 > 0.8
      const name = wide ? `low-detail-building-wide-${r3 > 0.9 ? 'a' : 'b'}` : SKY_NAMES[Math.floor(r3 * 14) % 14]
      const s = 4 + hash2(i, 9.9) * 3
      out.push({ name, kit: 'commercial', pos: [x, QY, z], s, r: Math.floor(r1 * 4) * (Math.PI / 2), lit: hash2(i, 4.4) > 0.72 })
    }
    // A few real towers closer in.
    const towers: [string, number, number][] = [
      ['building-skyscraper-a', -44, -56],
      ['building-skyscraper-c', 26, -60],
      ['building-skyscraper-d', 46, -64],
      ['building-skyscraper-e', -62, -60],
      ['building-skyscraper-c', 74, -54],
    ]
    for (const [name, x, z] of towers) out.push({ name, kit: 'commercial', pos: [x, QY, z], s: 4.2, r: 0, lit: hash2(x, z) > 0.5 })
    // Warehouses filling the blocks behind the yards.
    const sheds: [string, number, number, number][] = [
      ['building-m', -50, -28, 0.4],
      ['building-a', -34, -30, 0],
      ['building-g', 22, -30, 0],
      ['building-a', 48, -36, Math.PI / 2],
      ['building-m', 78, -28, 0],
      ['building-g', -64, -26, 0],
    ]
    for (const [name, x, z, r] of sheds) out.push({ name, kit: 'industrial', pos: [x, QY, z], s: 5, r, lit: true })
    return out
  }, [lite])
  return (
    <>
      {items.map((b, i) => (
        <Model key={i} kit={b.kit} name={b.name} position={b.pos} scale={b.s} rotation-y={b.r} lit={b.lit} shadow={b.kit === 'industrial'} />
      ))}
    </>
  )
}

function Containers() {
  const stacks: [string, V3, number][] = [
    ['shipping-container-a', [44, QY, -2], Math.PI / 2],
    ['shipping-container-b', [44, QY + 3.9, -2], Math.PI / 2],
    ['shipping-container-c', [44, QY, -6.4], Math.PI / 2],
    ['shipping-container-b', [26, QY, -2.5], Math.PI / 2],
    ['shipping-container-a', [-37, QY, -4], 0.1],
    ['shipping-container-c', [-37, QY + 3.9, -4], 0.1],
    ['shipping-container-b', [-33.5, QY, -4], 0],
  ]
  return (
    <>
      {stacks.map(([name, pos, r], i) => (
        <Model key={i} kit="industrial" name={name} position={pos} rotation-y={r} scale={3} lit={i % 2 === 0} />
      ))}
    </>
  )
}

function Rowboat({ c, r, speed, phase }: { c: [number, number]; r: number; speed: number; phase: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const a = clock.elapsedTime * speed + phase
    const x = c[0] + Math.cos(a) * r
    const z = c[1] + Math.sin(a) * r * 0.55
    g.position.set(x, -0.45 + waveY(x, z, clock.elapsedTime), z)
    g.rotation.y = Math.atan2(-Math.sin(a) * 0.55 * Math.sign(speed), Math.cos(a) * Math.sign(speed)) + Math.PI / 2
    g.rotation.z = Math.sin(clock.elapsedTime * 1.4 + phase) * 0.05
  })
  return (
    <group ref={ref}>
      <Model kit="pirate" name="boat-row-small" scale={1.1} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Town
// ---------------------------------------------------------------------------

type Data = { projects: Project[]; feed: Release[]; top: Project[]; tips: number }

function Town({ projects, feed, top, tips, labels, lite }: Data & { labels: boolean; lite: boolean }) {
  const realm = projects.find((p) => p.realmPath)
  const yardProjects = projects.filter((p) => !p.realmPath).slice(0, YARD_X.length)
  const yards = YARD_X.map((x, i) => ({ x, project: yardProjects[i], seed: yardProjects[i]?.slug ?? DEMO[i] }))
  const latest = feed[0]
  const tipped = yards.filter((y) => (y.project?.tips ?? 0) > 0)
  const routes = useMemo(() => {
    const to = (tipped.length ? tipped : yards.slice(0, 2)).map((y) => ({ from: [VAULT[0], QY + 10, VAULT[2]] as V3, to: [y.x - 3.4, QY + 4, -4.4] as V3, h: 9 }))
    // Fans' tips arrive from out on the water.
    to.push({ from: [52, 1, 46], to: [VAULT[0], QY + 10, VAULT[2]], h: 12 })
    return to
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipped.length, yards.map((y) => y.seed).join()])
  const walkers = useMemo(() => {
    const seeds = yards.map((y) => y.seed)
    return [
      { seed: seeds[0], a: [-38, -2] as [number, number], b: [-6, -2] as [number, number], speed: 1.5, phase: 0.1 },
      { seed: seeds[1], a: [-20, -19.8] as [number, number], b: [30, -19.8] as [number, number], speed: 1.8, phase: 0.6 },
      { seed: seeds[2], a: [8, -1.8] as [number, number], b: [40, -1.8] as [number, number], speed: 1.3, phase: 0.35 },
      { seed: seeds[3], a: [-24, -26] as [number, number], b: [6, -36] as [number, number], speed: 1.2, phase: 0.8 },
      { seed: seeds[0], a: [-60, -18] as [number, number], b: [-30, -18] as [number, number], speed: 1.6, phase: 0.2 },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yards.map((y) => y.seed).join()])
  const lampSpots = useMemo(() => {
    const out: [number, number][] = []
    for (let x = -60; x <= 76; x += 9) if (Math.abs(x - SLIP.x) > 6) out.push([x, -0.9])
    for (let x = -60; x <= 76; x += 12) out.push([x, -16.2], [x + 6, -21.8])
    return out
  }, [])
  const slipSeed = latest?.slug ?? yards[0].seed
  return (
    <>
      <Ground />
      <Lamps spots={lampSpots} />
      <Lighthouse />
      <Slipway release={latest} seed={slipSeed} labels={labels} />
      {yards.map((y, i) => (
        <Shipyard key={y.x} seed={y.seed} project={y.project} x={y.x} i={i} labels={labels} />
      ))}
      <Plaza feed={feed} top={top} labels={labels} />
      <Vault tips={tips} labels={labels} />
      <Factory seed={realm?.slug ?? 'shipbot'} project={realm} labels={labels} />
      <CoinFlow routes={routes} />
      {walkers.map((w, i) => (
        <Walker key={i} {...w} />
      ))}
      <Skyline lite={lite} />
      <Containers />
      <Rowboat c={[-10, 30]} r={14} speed={0.08} phase={0} />
      <Rowboat c={[20, 40]} r={18} speed={-0.06} phase={2} />
      <Bob at={[-18, -1.1, 52]} amp={1.6} rot={0.7}>
        <Model kit="pirate" name="ship-medium" />
      </Bob>
      <Bob at={[34, -1.1, 66]} amp={1.6} rot={-0.5}>
        <Model kit="pirate" name="ship-large" />
      </Bob>
    </>
  )
}

function Moonlight({ hq }: { hq: boolean }) {
  const light = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    const l = light.current
    if (!l) return
    l.position.copy(focus).addScaledVector(MOON_DIR, 90)
    l.target.position.copy(focus)
    l.target.updateMatrixWorld()
  })
  return (
    <directionalLight
      ref={light}
      intensity={2.6}
      color="#d6e6ff"
      castShadow
      shadow-mapSize={hq ? [2048, 2048] : [1024, 1024]}
      shadow-camera-left={-60}
      shadow-camera-right={60}
      shadow-camera-top={60}
      shadow-camera-bottom={-60}
      shadow-camera-far={220}
      shadow-bias={-0.0004}
      shadow-normalBias={0.04}
    />
  )
}

function Scene(props: Data & { labels: boolean; hq: boolean }) {
  return (
    <>
      <fogExp2 attach="fog" args={['#000000', 0.0058]} />
      <SkyDome />
      <Moon />
      <Environment resolution={128} frames={1}>
        <SkyDome boost={2} />
      </Environment>
      <Stars radius={300} depth={60} count={1600} factor={4} saturation={0} fade speed={0.3} />
      <hemisphereLight args={['#b8c8d8', '#060606', 0.7]} />
      <Moonlight hq={props.hq} />
      <directionalLight position={[20, 40, 120]} intensity={0.9} color="#e9f1ff" />
      <Water lite={!props.hq} />
      <Suspense fallback={null}>
        <Town {...props} lite={!props.hq} />
      </Suspense>
      <Sparkles count={60} scale={[120, 14, 60]} position={[0, 8, -10]} size={2.2} speed={0.25} opacity={0.6} color="#7deeff" noise={0.6} />
      <Rig />
    </>
  )
}

function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.95} luminanceSmoothing={0.2} radius={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.25} darkness={0.6} />
    </EffectComposer>
  )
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

preloadKits()

// World: the fixed full-screen harbor behind the landing page.
export default function World(props: Data) {
  const [ok] = useState(webglAvailable)
  const [hq] = useState(highQuality)
  const [labels, setLabels] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLabels(true), 1200)
    return () => clearTimeout(t)
  }, [])
  if (!ok) return null
  return (
    <Canvas
      shadows
      flat
      dpr={hq ? [1, 1.75] : [1, 1.25]}
      camera={{ position: STOPS.hero.pos, fov: 32, near: 0.5, far: 1000 }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
    >
      <Scene {...props} labels={labels} hq={hq} />
      <Effects />
    </Canvas>
  )
}

