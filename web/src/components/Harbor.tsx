import { Html, Stars } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { sprite } from './Pixel'
import { href } from '../lib/router'
import type { Project, Release } from '../lib/types'

// ---------------------------------------------------------------------------
// Voxel helpers: every model is one InstancedMesh with per-voxel colors, so a
// whole boat or the island is a single draw call.
// ---------------------------------------------------------------------------

type Vox = { p: [number, number, number]; c: string; s?: number }

const BOX = new THREE.BoxGeometry(1, 1, 1)

function Voxels({ voxels, emissive, castShadow = true, receiveShadow = true }: { voxels: Vox[]; emissive?: string; castShadow?: boolean; receiveShadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    voxels.forEach((v, i) => {
      const s = v.s ?? 1
      m.makeScale(s, s, s).setPosition(v.p[0], v.p[1], v.p[2])
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, c.set(v.c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [voxels])
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, voxels.length]} castShadow={castShadow} receiveShadow={receiveShadow}>
      <meshStandardMaterial roughness={0.85} metalness={0.05} emissive={emissive ?? '#000'} emissiveIntensity={emissive ? 1.4 : 0} />
    </instancedMesh>
  )
}

// Small deterministic noise for terrain.
function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}

const SAND = ['#e8b23a', '#dba22f', '#f0c24d', '#cf962a']
const SAND_DARK = ['#a8741f', '#9a6a1c']
const STONE = ['#efe6cf', '#e3d7b8', '#d8c9a4']

function islandVoxels(): Vox[] {
  const out: Vox[] = []
  const R = 11
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z * 1.15)
      if (d > R + hash2(x, z) * 1.2) continue
      const edge = R - d
      const h = Math.max(0, Math.min(2, Math.floor(edge / 3.2 + hash2(z, x) * 0.6)))
      for (let y = -1; y <= h; y++) {
        const top = y === h
        let c = top ? SAND[Math.floor(hash2(x * 3, z * 7) * SAND.length)] : SAND_DARK[(x + z + y) & 1]
        // A paved plaza in the middle, in rings.
        const pd = Math.hypot(x - 1, z + 1)
        if (top && pd < 4.2 && h >= 1) c = STONE[Math.floor(pd + hash2(x, z) * 0.8) % STONE.length]
        out.push({ p: [x, y, z], c })
      }
    }
  }
  // Plaza beacon ring.
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2
    out.push({ p: [1 + Math.round(Math.cos(t) * 2), 3, -1 + Math.round(Math.sin(t) * 2)], c: '#ffd207', s: 0.5 })
  }
  return out
}

function lighthouseVoxels(): Vox[] {
  const out: Vox[] = []
  for (let y = 0; y < 9; y++) {
    const stripe = Math.floor(y / 2) % 2 === 0 ? '#f2f0e9' : '#ffd207'
    for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, 1], [1, -1], [-1, -1]] as const) {
      if (y > 5 && Math.abs(x) + Math.abs(z) > 1) continue
      out.push({ p: [x, y, z], c: Math.abs(x) + Math.abs(z) === 2 ? '#3a352c' : stripe })
    }
  }
  // Gallery and cap.
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) out.push({ p: [x, 9, z], c: '#2a2620' })
  out.push({ p: [0, 11, 0], c: '#2a2620' })
  return out
}

function boatVoxels(hue: number): Vox[] {
  const out: Vox[] = []
  const hull = `hsl(${hue} 35% 22%)`
  const trim = '#ffd207'
  const deck = '#8a6236'
  // Hull: tapered at bow (+x) and stern.
  for (let x = -3; x <= 3; x++) {
    const w = x === 3 ? 0 : x === -3 || x === 2 ? 1 : 1
    for (let z = -w; z <= w; z++) {
      out.push({ p: [x, 0, z], c: hull })
      out.push({ p: [x, 1, z], c: z === -w || z === w || x === -3 || x === 3 ? trim : deck })
    }
  }
  out.push({ p: [4, 1, 0], c: trim })
  // Cabin.
  for (let x = -3; x <= -2; x++) for (let z = -1; z <= 1; z++) out.push({ p: [x, 2, z], c: '#f2f0e9' })
  out.push({ p: [-2, 3, 0], c: hull })
  // Mast and a two-tone sail from the project's color.
  for (let y = 2; y <= 8; y++) out.push({ p: [0, y, 0], c: '#5b4128', s: 0.6 })
  const sail = `hsl(${hue} 90% 72%)`
  const sail2 = `hsl(${hue} 85% 60%)`
  for (let y = 3; y <= 7; y++) {
    const len = 8 - y
    for (let x = 1; x <= len; x++) out.push({ p: [x, y, 0], c: (x + y) % 3 === 0 ? sail2 : sail, s: 0.92 })
  }
  out.push({ p: [0, 9, 0], c: trim, s: 0.7 })
  return out
}

function crateVoxels(): Vox[] {
  return [
    { p: [0, 0, 0], c: '#7a4e25' },
    { p: [1, 0, 0], c: '#86592b' },
    { p: [0, 0, 1], c: '#86592b' },
    { p: [0, 1, 0], c: '#7a4e25' },
    { p: [0.5, 1.6, 0.5], c: '#ffd207', s: 0.6 },
  ]
}

// ---------------------------------------------------------------------------
// Water: a field of voxel tiles that swell in waves.
// ---------------------------------------------------------------------------

// Water: one big low-poly sheet whose vertices swell in waves, flat-shaded so
// each facet catches the sunset differently.
function Water() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 260, 110, 110)
    g.rotateX(-Math.PI / 2)
    return g.toNonIndexed()
  }, [])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  useFrame(({ clock }) => {
    const pos = geo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    const t = clock.elapsedTime
    for (let i = 0; i < arr.length; i += 3) {
      const x = base[i]
      const z = base[i + 2]
      arr[i + 1] = -0.9 + waveY(x, z, t) + Math.sin(x * 0.11 + z * 0.07 + t * 0.6) * 0.35
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color="#0c2a44" roughness={0.42} metalness={0.25} flatShading />
    </mesh>
  )
}

function waveY(x: number, z: number, t: number) {
  return Math.sin(x * 0.35 + t * 1.1) * 0.18 + Math.cos(z * 0.28 + t * 0.8) * 0.18
}

// ---------------------------------------------------------------------------
// Scene pieces

// useLabelFade hides a label while its anchor sits behind the hero copy (left side).
function useLabelFade(anchor: React.RefObject<THREE.Object3D | null>) {
  const label = useRef<HTMLDivElement>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }) => {
    const a = anchor.current
    const el = label.current
    if (!a || !el) return
    a.getWorldPosition(v)
    v.y += 5
    v.project(camera)
    const show = v.x > 0.22 && v.x < 0.95 && v.y < 0.9
    el.style.opacity = show ? '1' : '0'
    el.style.pointerEvents = show ? 'auto' : 'none'
  })
  return label
}
// ---------------------------------------------------------------------------

function Label({ title, sub, to, live, innerRef }: { title: string; sub: string; to: string; live?: boolean; innerRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={innerRef} className="transition-opacity duration-300">
    <a
      href={to}
      className="pointer-events-auto flex -translate-x-1/2 items-center gap-2 rounded-[10px] border border-white/15 bg-ink-950/80 px-2.5 py-1.5 whitespace-nowrap shadow-xl backdrop-blur transition hover:border-brand-400/60"
    >
      <span className={`size-1.5 rounded-[1px] ${live ? 'animate-pulse bg-brand-400' : 'bg-ink-300'}`} />
      <span className="text-[12px] font-semibold text-ink-100">{title}</span>
      <span className="font-mono text-[10.5px] text-brand-300">{sub}</span>
    </a>
    </div>
  )
}

function Boat({ project, pos, rot, labels }: { project: Project; pos: [number, number, number]; rot: number; labels: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const hue = useMemo(() => sprite(project.slug).hue, [project.slug])
  const voxels = useMemo(() => boatVoxels(hue), [hue])
  const label = useLabelFade(ref)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    g.position.y = pos[1] + waveY(pos[0], pos[2], t) * 0.9
    g.rotation.z = Math.sin(t * 1.2 + pos[0]) * 0.05
    g.rotation.x = Math.cos(t * 0.9 + pos[2]) * 0.04
  })
  return (
    <group ref={ref} position={pos} rotation={[0, rot, 0]} scale={0.55}>
      <Voxels voxels={voxels} />
      {labels && (
        <Html position={[0, 12, 0]} center={false} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <Label innerRef={label} title={project.name} sub={project.latest?.version ?? 'new'} to={href.project(project.slug)} />
        </Html>
      )}
    </group>
  )
}

// The departing ship: the latest release sails out to the horizon on a loop.
function Departing({ release, labels }: { release: Release; labels: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const hue = useMemo(() => sprite(release.slug).hue, [release.slug])
  const voxels = useMemo(() => boatVoxels(hue), [hue])
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(6, 0, 9),
        new THREE.Vector3(12, 0, 6),
        new THREE.Vector3(16, 0, -4),
        new THREE.Vector3(10, 0, -18),
        new THREE.Vector3(2, 0, -30),
      ]),
    [],
  )
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const label = useLabelFade(ref)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const period = 26
    const u = (clock.elapsedTime % period) / period
    curve.getPointAt(u, g.position)
    curve.getTangentAt(Math.min(u + 0.001, 1), tmp)
    g.rotation.y = Math.atan2(-tmp.z, tmp.x)
    g.position.y = -0.3 + waveY(g.position.x, g.position.z, clock.elapsedTime)
    const s = 0.6 * (u > 0.85 ? (1 - u) / 0.15 : u < 0.05 ? u / 0.05 : 1)
    g.scale.setScalar(Math.max(0.001, s))
  })
  return (
    <group ref={ref}>
      <Voxels voxels={voxels} />
      {/* Wake */}
      <Voxels voxels={[-5, -6.5, -8].map((x, i) => ({ p: [x, 0, 0] as [number, number, number], c: '#f2f0e9', s: 0.7 - i * 0.18 }))} castShadow={false} />
      {labels && (
        <Html position={[0, 12, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <Label innerRef={label} title={`${release.projectName} shipping`} sub={release.version} to={href.release(release.slug, release.n)} live />
        </Html>
      )}
    </group>
  )
}

function Lighthouse({ pos }: { pos: [number, number, number] }) {
  const beam = useRef<THREE.Group>(null)
  const voxels = useMemo(() => lighthouseVoxels(), [])
  useFrame(({ clock }) => {
    if (beam.current) beam.current.rotation.y = clock.elapsedTime * 0.7
  })
  return (
    <group position={pos} scale={0.75}>
      <Voxels voxels={voxels} />
      <mesh position={[0, 10, 0]}>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial color="#ffe98a" emissive="#ffd207" emissiveIntensity={3} />
      </mesh>
      <pointLight position={[0, 10, 0]} color="#ffd207" intensity={18} distance={22} decay={1.6} />
      <group ref={beam} position={[0, 10, 0]}>
        <mesh position={[9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[2.6, 18, 24, 1, true]} />
          <meshBasicMaterial color="#ffc940" transparent opacity={0.045} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

// Coins rising from a tipped ship.
function Coins({ origin, count = 4 }: { origin: [number, number, number]; count?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => i / count), [count])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    seeds.forEach((s, i) => {
      const m = refs.current[i]
      if (!m) return
      const u = (t * 0.25 + s) % 1
      m.position.set(origin[0] + Math.sin((u + s) * 6) * 0.6, origin[1] + 2 + u * 7, origin[2] + Math.cos((u + s) * 5) * 0.6)
      m.rotation.y = t * 3 + i
      const k = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1
      m.scale.setScalar(Math.max(0.001, k * 0.55))
    })
  })
  return (
    <>
      {seeds.map((_, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.16, 16]} />
          <meshStandardMaterial color="#ffd207" emissive="#c99c00" emissiveIntensity={0.9} metalness={0.8} roughness={0.25} />
        </mesh>
      ))}
    </>
  )
}

function Docks() {
  const voxels = useMemo(() => {
    const out: Vox[] = []
    const piers: [number, number, number, number][] = [
      // x0, z0, dx, dz (direction of the pier)
      [8, 4, 1, 0.35],
      [-2, 9, 0.1, 1],
      [-9, 3, -1, 0.3],
      [5, -8, 0.6, -1],
    ]
    for (const [x0, z0, dx, dz] of piers) {
      const len = Math.hypot(dx, dz)
      for (let i = 0; i < 7; i++) {
        const x = Math.round(x0 + (dx / len) * i)
        const z = Math.round(z0 + (dz / len) * i)
        out.push({ p: [x, 0, z], c: i % 2 ? '#5a3d24' : '#6b4a2b' })
        if (i % 3 === 2) out.push({ p: [x, -1, z], c: '#3b2817' })
      }
    }
    return out
  }, [])
  return <Voxels voxels={voxels} />
}

// Slow camera drift plus mouse parallax; never captures scroll or drag.
function Rig({ target }: { target: [number, number, number] }) {
  const { camera, pointer } = useThree()
  const base = useMemo(() => new THREE.Vector3(52, 27, 50), [])
  const look = useMemo(() => new THREE.Vector3(...target), [target])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const ang = Math.sin(t * 0.05) * 0.12
    const x = base.x * Math.cos(ang) - base.z * Math.sin(ang) + pointer.x * 2.2
    const z = base.x * Math.sin(ang) + base.z * Math.cos(ang)
    const y = base.y + pointer.y * 1.4
    camera.position.lerp(new THREE.Vector3(x, y, z), 1 - Math.exp(-dt * 2))
    camera.lookAt(look)
  })
  return null
}

function Scene({ projects, latest, labels }: { projects: Project[]; latest?: Release; labels: boolean }) {
  const island = useMemo(() => islandVoxels(), [])
  const crates = useMemo(() => crateVoxels(), [])
  // Moorings next to the piers.
  const moorings: { pos: [number, number, number]; rot: number }[] = [
    { pos: [13, -0.2, 7.5], rot: -0.35 },
    { pos: [1, -0.2, 15.5], rot: -1.5 },
    { pos: [-15, -0.2, 6.5], rot: 2.9 },
    { pos: [10, -0.2, -14], rot: 1.0 },
    { pos: [17, -0.2, -2], rot: 0.2 },
    { pos: [-6, -0.2, -14], rot: 2.2 },
  ]
  const moored = projects.filter((p) => p.slug !== latest?.slug).slice(0, moorings.length)
  return (
    <>
      <fog attach="fog" args={['#0c0b0a', 80, 170]} />
      <hemisphereLight args={['#ffdca0', '#1a1208', 0.85]} />
      <directionalLight
        position={[-30, 26, -22]}
        intensity={2.6}
        color="#ffb35c"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[40, 30, 45]} intensity={1.3} color="#ffe2b8" />
      <Stars radius={120} depth={40} count={1600} factor={3} saturation={0} fade speed={0.4} />
      {/* Low sun on the horizon. */}
      <mesh position={[-70, 4, -95]}>
        <sphereGeometry args={[9, 32, 32]} />
        <meshBasicMaterial color="#ffcf5a" toneMapped={false} />
      </mesh>

      <Water />
      <Voxels voxels={island} />
      <Docks />
      <group position={[-4, 3, 3]}>
        <Voxels voxels={crates} />
      </group>
      <group position={[6, 2, -4]}>
        <Voxels voxels={crates} />
      </group>
      <Lighthouse pos={[-6, 2, -5]} />

      {moored.map((p, i) => (
        <group key={p.slug}>
          <Boat project={p} pos={moorings[i].pos} rot={moorings[i].rot} labels={labels} />
          {p.tips > 0 && <Coins origin={moorings[i].pos} />}
        </group>
      ))}
      {latest && <Departing release={latest} labels={labels} />}
      <Rig target={[-19, 1, 19]} />
    </>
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

// Harbor is the hero's 3D backdrop. It pauses when scrolled out of view.
export default function Harbor({ projects, latest, eventSource }: { projects: Project[]; latest?: Release; eventSource?: React.RefObject<HTMLElement | null> }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [ok] = useState(webglAvailable)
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
        eventSource={eventSource as React.RefObject<HTMLElement>}
        eventPrefix="client"
        dpr={[1, 1.75]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [50, 33, 47], fov: 30, near: 1, far: 320 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <Scene projects={projects} latest={latest} labels={labels} />
      </Canvas>
    </div>
  )
}
