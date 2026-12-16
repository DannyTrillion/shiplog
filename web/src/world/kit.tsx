import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'

// ---------------------------------------------------------------------------
// Kenney's CC0 kits (pirate, industrial city, commercial city). Every model in
// a kit samples one small palette texture, so restyling the texture restyles
// the kit: we turn it into night greys, and turn glass (and, in the city kits,
// the orange trim) into a cyan glow map.
// ---------------------------------------------------------------------------

export type Kit = 'pirate' | 'industrial' | 'commercial'

const BASE = `${import.meta.env.BASE_URL}models/`
export const modelUrl = (kit: Kit, name: string) => `${BASE}${kit}/${name}.glb`

type Mats = { lit: THREE.MeshStandardMaterial; dim: THREE.MeshStandardMaterial }
const cache = new Map<Kit, Mats>()

const CYAN = [27, 225, 255]

function nightify(img: { width: number; height: number } & CanvasImageSource, kit: Kit) {
  const w = img.width
  const h = img.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const base = ctx.getImageData(0, 0, w, h)
  const glow = ctx.createImageData(w, h)
  const d = base.data
  const g = glow.data
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const gr = d[i + 1]
    const b = d[i + 2]
    const l = (0.2126 * r + 0.7152 * gr + 0.0722 * b) / 255
    const glass = kit === 'pirate' ? b > r + 70 && b > gr + 20 : b > r + 25 && b >= gr - 12 && l > 0.28
    const trim = kit !== 'pirate' && r > 190 && b < 120 && r - b > 110 && gr > 70
    let v: number
    if (glass || trim) {
      v = 0.06
      const k = trim ? 0.5 : 0.3 + 0.7 * l
      g[i] = CYAN[0] * k
      g[i + 1] = CYAN[1] * k
      g[i + 2] = CYAN[2] * k
    } else {
      // Brightness kept, colour dropped: white walls become pale grey, wood
      // and roofs mid to dark grey.
      v = 0.05 + Math.pow(l, 1.15) * 0.66
    }
    d[i] = Math.min(255, v * 255 * 0.96)
    d[i + 1] = Math.min(255, v * 255 * 0.98)
    d[i + 2] = Math.min(255, v * 255 * 1.04)
    g[i + 3] = 255
  }
  ctx.putImageData(base, 0, 0)
  const map = new THREE.CanvasTexture(canvas)
  const gc = document.createElement('canvas')
  gc.width = w
  gc.height = h
  gc.getContext('2d')!.putImageData(glow, 0, 0)
  const emissive = new THREE.CanvasTexture(gc)
  for (const t of [map, emissive]) {
    t.flipY = false
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
  }
  return { map, emissive }
}

function kitMaterials(kit: Kit, scene: THREE.Object3D): Mats {
  const hit = cache.get(kit)
  if (hit) return hit
  let src: THREE.Texture | null = null
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (!src && m && m.map) src = m.map
  })
  const tex = src as THREE.Texture | null
  const make = (glow: number) => {
    if (!tex || !tex.image) return new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.85 })
    const { map, emissive } = nightify(tex.image as HTMLImageElement, kit)
    return new THREE.MeshStandardMaterial({ map, emissiveMap: emissive, emissive: new THREE.Color('#ffffff'), emissiveIntensity: glow, roughness: 0.82, metalness: 0.06 })
  }
  const lit = make(1.7)
  const dim = lit.clone()
  dim.emissiveIntensity = 0.35
  const mats = { lit, dim }
  cache.set(kit, mats)
  return mats
}

export function Model({ kit, name, lit = true, shadow = true, ...rest }: { kit: Kit; name: string; lit?: boolean; shadow?: boolean } & React.ComponentProps<'group'>) {
  const { scene } = useGLTF(modelUrl(kit, name))
  const obj = useMemo(() => {
    const mats = kitMaterials(kit, scene)
    const o = scene.clone(true)
    o.traverse((c) => {
      const m = c as THREE.Mesh
      if (!m.isMesh) return
      m.material = lit ? mats.lit : mats.dim
      m.castShadow = shadow
      m.receiveShadow = true
    })
    return o
  }, [scene, kit, lit, shadow])
  return (
    <group {...rest}>
      <primitive object={obj} />
    </group>
  )
}

export const MODELS: Record<Kit, string[]> = {
  pirate: ['ship-large', 'ship-medium', 'ship-small', 'boat-row-small', 'structure-platform-dock', 'crate', 'crate-bottles', 'barrel', 'rocks-a', 'rocks-b', 'rocks-c'],
  industrial: ['building-a', 'building-c', 'building-e', 'building-g', 'building-m', 'chimney-large', 'detail-tank-large', 'water-tower', 'shipping-container-a', 'shipping-container-b', 'shipping-container-c'],
  commercial: [
    'building-skyscraper-a',
    'building-skyscraper-b',
    'building-skyscraper-c',
    'building-skyscraper-d',
    'building-skyscraper-e',
    'building-e',
    'low-detail-building-a',
    'low-detail-building-b',
    'low-detail-building-c',
    'low-detail-building-d',
    'low-detail-building-e',
    'low-detail-building-f',
    'low-detail-building-g',
    'low-detail-building-h',
    'low-detail-building-i',
    'low-detail-building-j',
    'low-detail-building-k',
    'low-detail-building-l',
    'low-detail-building-m',
    'low-detail-building-n',
    'low-detail-building-wide-a',
    'low-detail-building-wide-b',
  ],
}

export function preloadKits() {
  for (const kit of Object.keys(MODELS) as Kit[]) for (const name of MODELS[kit]) useGLTF.preload(modelUrl(kit, name))
}
