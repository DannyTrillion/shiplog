import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'

// The moon hangs high over the town, a little to the left.
export const MOON_DIR = new THREE.Vector3(-0.42, 0.5, -0.76).normalize()

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`
const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uMoon; uniform float uBoost;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.5, h));
  float m = max(dot(d, uMoon), 0.0);
  // City glow along the horizon behind the town, plus a halo round the moon.
  float behind = smoothstep(0.2, -0.9, d.z) * (1.0 - smoothstep(0.0, 0.25, h));
  col += uGlow * behind * 0.9 * uBoost;
  col += vec3(0.55, 0.75, 0.85) * (pow(m, 24.0) * 0.12 + pow(m, 400.0) * 0.4) * uBoost;
  if (h < 0.0) col = mix(uHorizon * 0.6, vec3(0.0), smoothstep(0.0, -0.1, h));
  gl_FragColor = vec4(col, 1.0);
}`

export function SkyDome({ boost = 1 }: { boost?: number }) {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color('#000000') },
      uHorizon: { value: new THREE.Color('#07090b') },
      uGlow: { value: new THREE.Color('#06262e') },
      uMoon: { value: MOON_DIR },
      uBoost: { value: boost },
    }),
    [boost],
  )
  return (
    <mesh scale={400} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial vertexShader={SKY_VERT} fragmentShader={SKY_FRAG} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  )
}

export function Moon() {
  const p = useMemo(() => MOON_DIR.clone().multiplyScalar(380), [])
  return (
    <mesh position={p} renderOrder={-1}>
      <sphereGeometry args={[7, 32, 16]} />
      <meshBasicMaterial color={[2.2, 2.4, 2.5]} toneMapped={false} fog={false} />
    </mesh>
  )
}

export function waveY(x: number, z: number, t: number) {
  return Math.sin(x * 0.32 + t * 0.9) * 0.12 + Math.cos(z * 0.26 + t * 0.7) * 0.12 + Math.sin((x + z) * 0.09 + t * 0.45) * 0.18
}

// A wireframe sea: flat calm inside the harbor, rolling swells further out,
// fading into the dark. A black floor underneath hides what sits below.
export function Water({ lite }: { lite?: boolean }) {
  const geo = useMemo(() => {
    const seg = lite ? 110 : 170
    const g = new THREE.PlaneGeometry(420, 260, seg, Math.round(seg * 0.62))
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0, 130)
    return g
  }, [lite])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  const calm = useMemo(() => {
    const out = new Float32Array(base.length / 3)
    for (let i = 0; i < out.length; i++) out[i] = THREE.MathUtils.smoothstep(base[i * 3 + 2], 28, 110)
    return out
  }, [base])
  useFrame(({ clock }) => {
    const pos = geo.attributes.position as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    const t = clock.elapsedTime
    for (let i = 0, v = 0; i < arr.length; i += 3, v++) {
      const x = base[i]
      const z = base[i + 2]
      const swell = Math.sin(x * 0.04 + t * 0.35) * Math.cos(z * 0.05 - t * 0.25) * 4.2 + Math.sin((x - z) * 0.08 + t * 0.5) * 1.1
      arr[i + 1] = -0.35 + waveY(x, z, t) + swell * calm[v]
    }
    pos.needsUpdate = true
  })
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 130]}>
        <planeGeometry args={[420, 260]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh geometry={geo}>
        <meshBasicMaterial color="#8a919b" wireframe transparent opacity={0.24} />
      </mesh>
    </>
  )
}

// A soft light cone: brightest at the source, fading along its length and at
// its silhouette, so it never shows a hard edge.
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
export function BeamMaterial({ color = '#8cf2ff', opacity = 0.28 }: { color?: string; opacity?: number }) {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } }), [color, opacity])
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
