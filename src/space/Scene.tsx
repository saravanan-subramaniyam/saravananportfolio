import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PLANETS, SUN_RADIUS, type PlanetData } from './planets'
import { SPEED, bodies, clamp, damp, hover, journey, mix, pointer, sim, smooth } from './config'
import { updateJourney } from './journey'
import { makeRadialTexture, makeTrailTexture, type PlanetTexture } from './textures'

export type Assets = {
  planets: Record<string, PlanetTexture>
  ring?: THREE.Texture
  nebulae: THREE.Texture[]
}

type CommonProps = { reduced: boolean; mobile: boolean }

/* =====================================================================
   Camera rig: scroll journey, mouse parallax, warp FOV, simulation clock
===================================================================== */
export function Rig({ reduced }: { reduced: boolean }) {
  const { camera, size, setDpr } = useThree()
  const lastDoc = useRef(0)
  const perf = useRef({ n: 0, sum: 0, done: false })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const now = performance.now()
    const cam = camera as THREE.PerspectiveCamera

    // Adaptive quality: if the first ~4s of real rendering are slow, drop the pixel ratio once.
    const visible = window.scrollY > 2 || journey.active
    if (!reduced && !perf.current.done && visible) {
      perf.current.n++
      if (perf.current.n > 30) perf.current.sum += delta
      if (perf.current.n === 210) {
        perf.current.done = true
        if (perf.current.sum / 180 > 0.026) setDpr(1)
      }
    }

    updateJourney(now)
    const w = journey.warp
    if (!reduced) sim.t += dt * SPEED * (1 + 3.5 * w)

    if (now - lastDoc.current > 600) {
      lastDoc.current = now
      sim.maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    }
    const sy = window.scrollY
    if (reduced) {
      sim.scrollY = 0
      sim.s = 0
    } else {
      sim.scrollY = damp(sim.scrollY, sy, 4, dt)
      if (journey.active) sim.s = mix(journey.sFrom, journey.sTo, smooth(0.1, 0.9, journey.p))
      else sim.s = damp(sim.s, clamp(sy / sim.maxScroll), 3, dt)
      const mouse = pointer.type === 'mouse'
      sim.mx = damp(sim.mx, mouse ? pointer.nx : 0, 3, dt)
      sim.my = damp(sim.my, mouse ? pointer.ny : 0, 3, dt)
    }

    const aspect = size.width / size.height
    const portrait = aspect < 1 ? 1 + (1 - aspect) * 0.9 : 1
    const phi = -0.55 + sim.s * 1.7
    // Normal view orbits the whole system; during a warp the camera dives down into the inner orbits.
    const R = (108 - sim.s * 22) * portrait * (1 - 0.72 * w)
    const H = (40 - sim.s * 16) * portrait * (1 - 0.88 * w)
    cam.position.set(Math.sin(phi) * R, H, Math.cos(phi) * R)
    cam.lookAt(0, -2, 0)
    if (journey.active) cam.rotateZ(Math.sin(Math.PI * journey.p) * 0.1 * journey.dir)
    cam.translateX(sim.mx * 5 * (1 - w))
    cam.translateY(sim.my * 3 * (1 - w))

    const fov = (aspect < 1 ? 58 : 46) + 48 * w
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
  })
  return null
}

/** Takes over rendering so the scene can idle cheaply while the hero video covers it. */
export function RenderGate({ reduced }: { reduced: boolean }) {
  const f = useRef(0)
  useFrame(({ gl, scene, camera }) => {
    f.current++
    const idle = !reduced && window.scrollY < 2 && !journey.active && f.current > 45
    if (idle && f.current % 8 !== 0) return
    gl.render(scene, camera)
  }, 1)
  return null
}

/* =====================================================================
   Hover detection (ray vs. generous bounding spheres, every other frame)
===================================================================== */
export function Interaction({ onHover, reduced }: { onHover: (i: number) => void; reduced: boolean }) {
  const { camera } = useThree()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const v2 = useMemo(() => new THREE.Vector2(), [])
  const sphere = useMemo(() => new THREE.Sphere(), [])
  const centre = useMemo(() => new THREE.Vector3(), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const frame = useRef(0)
  const last = useRef(-1)

  useFrame(() => {
    if (reduced) return
    frame.current++
    if (frame.current % 2) return
    let idx = -1
    const live = pointer.allowed && !journey.active && (pointer.type !== 'touch' || performance.now() < pointer.touchUntil)
    if (live) {
      v2.set(pointer.nx, pointer.ny)
      ray.setFromCamera(v2, camera)
      let best = Infinity
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i]
        if (!b.obj) continue
        b.obj.getWorldPosition(centre)
        const d = camera.position.distanceTo(centre)
        sphere.set(centre, Math.max(b.radius * 1.5, d * 0.02))
        if (ray.ray.intersectSphere(sphere, hit)) {
          const t = hit.distanceTo(camera.position)
          if (t < best) {
            best = t
            idx = i
          }
        }
      }
    }
    hover.index = idx
    if (idx !== last.current) {
      last.current = idx
      onHover(idx)
    }
  })
  return null
}

/* =====================================================================
   Sun
===================================================================== */
const sunVert = /* glsl */ `
varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
void main() {
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`
const sunFrag = /* glsl */ `
uniform float uTime;
varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5; float s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec3 p = normalize(vPos) * 2.2;
  float n  = fbm(p + vec3(0.0, uTime * 0.05, 0.0));
  float n2 = fbm(p * 2.0 - vec3(uTime * 0.08, 0.0, uTime * 0.03));
  float t = clamp(n * 0.75 + n2 * 0.55, 0.0, 1.0);
  vec3 c1 = vec3(1.0, 0.88, 0.40);
  vec3 c2 = vec3(1.0, 0.48, 0.10);
  vec3 c3 = vec3(0.78, 0.20, 0.03);
  vec3 col = mix(c3, c2, smoothstep(0.25, 0.60, t));
  col = mix(col, c1, smoothstep(0.50, 0.85, t));
  float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.2);
  col += vec3(1.0, 0.55, 0.18) * fres * 0.7;
  gl_FragColor = vec4(col * 1.25, 1.0);
}`

function Sun({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const glowA = useRef<THREE.SpriteMaterial>(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const amt = useRef(0)
  const glowTex = useMemo(
    () => makeRadialTexture([[0, 'rgba(255,236,170,1)'], [0.16, 'rgba(255,176,70,0.6)'], [0.42, 'rgba(255,112,30,0.18)'], [1, 'rgba(255,80,20,0)']]),
    [],
  )
  const haloTex = useMemo(
    () => makeRadialTexture([[0, 'rgba(150,120,255,0.38)'], [0.35, 'rgba(96,76,230,0.14)'], [0.7, 'rgba(50,60,190,0.05)'], [1, 'rgba(30,40,150,0)']]),
    [],
  )
  useEffect(() => {
    bodies[0].obj = group.current
    return () => {
      bodies[0].obj = null
    }
  }, [])
  useEffect(() => () => { glowTex.dispose(); haloTex.dispose() }, [glowTex, haloTex])

  useFrame((_, dt) => {
    uniforms.uTime.value = sim.t
    if (reduced) return
    amt.current = damp(amt.current, hover.index === 0 ? 1 : 0, 7, Math.min(dt, 0.1))
    group.current?.scale.setScalar(1 + 0.05 * amt.current)
    if (glowA.current) glowA.current.opacity = 0.9 + 0.1 * amt.current + 0.04 * Math.sin(sim.t * 1.7)
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[SUN_RADIUS, 64, 64]} />
        <shaderMaterial uniforms={uniforms} vertexShader={sunVert} fragmentShader={sunFrag} />
      </mesh>
      <sprite scale={[SUN_RADIUS * 8, SUN_RADIUS * 8, 1]}>
        <spriteMaterial ref={glowA} map={glowTex} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite scale={[SUN_RADIUS * 17, SUN_RADIUS * 17, 1]}>
        <spriteMaterial map={haloTex} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <pointLight color="#fff0d2" intensity={16} decay={0.5} distance={0} />
    </group>
  )
}

/* =====================================================================
   Planets
===================================================================== */
const rimVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vL;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vec4 sunV = viewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vL = normalize(sunV.xyz - mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
const rimFrag = /* glsl */ `
uniform vec3 uColor; uniform float uIntensity;
varying vec3 vN; varying vec3 vV; varying vec3 vL;
void main() {
  float rim = pow(1.0 - max(dot(vN, vV), 0.0), 2.4);
  float lit = clamp(dot(vN, vL) * 0.5 + 0.62, 0.12, 1.0);
  gl_FragColor = vec4(uColor, rim * lit * uIntensity);
}`

function Rings({ radius, inner, outer, texture }: { radius: number; inner: number; outer: number; texture?: THREE.Texture }) {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(radius * inner, radius * outer, 160, 1)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      uv.setXY(i, (v.length() - radius * inner) / (radius * (outer - inner)), 0.5)
    }
    return g
  }, [radius, inner, outer])
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial key={texture ? 'tex' : 'flat'} map={texture ?? null} color={texture ? '#ffffff' : '#d9c7a0'} transparent opacity={texture ? 1 : 0.5} side={THREE.DoubleSide} roughness={1} metalness={0} depthWrite={false} />
    </mesh>
  )
}

function Planet({ data, index, tex, ringTex, reduced, mobile, haloTex }: { data: PlanetData; index: number; tex?: PlanetTexture; ringTex?: THREE.Texture; reduced: boolean; mobile: boolean; haloTex: THREE.Texture }) {
  const pos = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.Sprite>(null)
  const rim = useRef<THREE.ShaderMaterial>(null)
  const amt = useRef(0)
  const b = data.a * Math.sqrt(1 - data.e * data.e)
  const seg = mobile ? 40 : 64

  const line = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < 256; i++) {
      const E = (i / 256) * Math.PI * 2
      pts.push(new THREE.Vector3(data.a * (Math.cos(E) - data.e), 0, b * Math.sin(E)))
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts)
    const m = new THREE.LineBasicMaterial({ color: data.glow, transparent: true, opacity: 0.09, depthWrite: false })
    return new THREE.LineLoop(g, m)
  }, [data, b])
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose() }, [line])

  const rimUniforms = useMemo(() => ({ uColor: { value: new THREE.Color(data.glow) }, uIntensity: { value: 0.9 } }), [data.glow])

  useEffect(() => {
    bodies[index].obj = pos.current
    return () => {
      bodies[index].obj = null
    }
  }, [index])

  const place = () => {
    const M = data.M0 + (Math.PI * 2 * sim.t) / data.T
    let E = M
    for (let i = 0; i < 4; i++) E -= (E - data.e * Math.sin(E) - M) / (1 - data.e * Math.cos(E))
    pos.current?.position.set(data.a * (Math.cos(E) - data.e), 0, b * Math.sin(E))
  }
  useEffect(place) // initial / reduced-motion placement

  useFrame((_, delta) => {
    if (reduced) return
    const dt = Math.min(delta, 0.1)
    place()
    if (spin.current) spin.current.rotation.y += dt * SPEED * data.spin * (1 + 3.5 * journey.warp)
    amt.current = damp(amt.current, hover.index === index ? 1 : 0, 8, dt)
    const a = amt.current
    body.current?.scale.setScalar(1 + 0.18 * a)
    rimUniforms.uIntensity.value = 0.9 + 1.1 * a
    if (halo.current) {
      halo.current.scale.setScalar(data.radius * (5 + 2.2 * a))
      ;(halo.current.material as THREE.SpriteMaterial).opacity = 0.26 + 0.5 * a
    }
    ;(line.material as THREE.LineBasicMaterial).opacity = 0.09 + 0.34 * a
  })

  const rough = data.name === 'Earth' ? 0.78 : 0.92
  return (
    <group rotation={[data.incl, data.omega, 0]}>
      <primitive object={line} />
      <group ref={pos}>
        <group ref={body}>
          <group rotation={[0, 0, data.tilt]}>
            <mesh ref={spin}>
              <sphereGeometry args={[data.radius, seg, seg]} />
              <meshStandardMaterial key={tex ? 'tex' : 'flat'} color={tex ? '#ffffff' : data.color} map={tex?.map ?? null} bumpMap={tex?.bump ?? null} bumpScale={1.5} roughness={rough} metalness={0} />
            </mesh>
            {data.rings && <Rings radius={data.radius} inner={data.rings.inner} outer={data.rings.outer} texture={ringTex} />}
          </group>
          <mesh>
            <sphereGeometry args={[data.radius * 1.045, 48, 48]} />
            <shaderMaterial ref={rim} uniforms={rimUniforms} vertexShader={rimVert} fragmentShader={rimFrag} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        <sprite ref={halo} scale={[data.radius * 5, data.radius * 5, 1]}>
          <spriteMaterial map={haloTex} color={data.glow} blending={THREE.AdditiveBlending} transparent opacity={0.26} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}

export function SolarSystem({ assets, reduced, mobile }: { assets: Assets } & CommonProps) {
  const haloTex = useMemo(() => makeRadialTexture([[0, 'rgba(255,255,255,0.85)'], [0.22, 'rgba(255,255,255,0.3)'], [0.55, 'rgba(255,255,255,0.07)'], [1, 'rgba(255,255,255,0)']]), [])
  useEffect(() => () => haloTex.dispose(), [haloTex])
  return (
    <>
      <ambientLight intensity={0.34} color="#8fa2ff" />
      <Sun reduced={reduced} />
      {PLANETS.map((p, i) => (
        <Planet key={p.name} data={p} index={i + 1} tex={assets.planets[p.name]} ringTex={assets.ring} reduced={reduced} mobile={mobile} haloTex={haloTex} />
      ))}
    </>
  )
}

/* =====================================================================
   Deep space: stars, nebulae, shooting stars
===================================================================== */
const starVert = /* glsl */ `
attribute float aSize; attribute float aPhase; attribute vec3 aColor;
uniform float uTime; uniform float uPR; uniform float uWarp;
varying vec3 vColor; varying float vA;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  float tw = 0.72 + 0.28 * sin(uTime * (0.8 + aPhase * 1.6) + aPhase * 40.0);
  gl_PointSize = aSize * uPR * (0.9 + 0.35 * tw) * (1.0 + uWarp * 0.8);
  vColor = aColor; vA = tw;
}`
const starFrag = /* glsl */ `
varying vec3 vColor; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor, a * a * vA);
}`

const STAR_PALETTE: [number, number, number][] = [
  [1, 1, 1], [1, 1, 1], [0.78, 0.86, 1], [0.7, 0.8, 1], [1, 0.9, 0.76], [0.86, 0.76, 1],
]

function StarLayer({ count, k, rate, size, reduced }: { count: number; k: number; rate: number; size: number; reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { gl } = useThree()
  const { geometry, uniforms } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    const ph = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const r = 1100 + Math.random() * 900
      const u = Math.random() * 2 - 1
      const t = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      pos.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3)
      col.set(STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)], i * 3)
      sz[i] = size * (0.5 + Math.pow(Math.random(), 2.6) * 1.9)
      ph[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
    return { geometry: g, uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uWarp: { value: 0 } } }
  }, [count, size])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(() => {
    uniforms.uPR.value = gl.getPixelRatio()
    uniforms.uTime.value = sim.t
    uniforms.uWarp.value = journey.warp
    if (reduced || !group.current) return
    // Parallax: nearer layers shift more with scroll
    group.current.position.y = sim.scrollY * 0.03 * k
    group.current.rotation.y = sim.t * rate
  })
  return (
    <group ref={group}>
      <points geometry={geometry} frustumCulled={false} renderOrder={-5}>
        <shaderMaterial uniforms={uniforms} vertexShader={starVert} fragmentShader={starFrag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  )
}

export function Stars({ mobile, reduced }: CommonProps) {
  const total = mobile ? 3200 : 7000
  return (
    <>
      <StarLayer count={Math.round(total * 0.55)} k={0.35} rate={0.0006} size={1.5} reduced={reduced} />
      <StarLayer count={Math.round(total * 0.3)} k={0.7} rate={0.0011} size={2.0} reduced={reduced} />
      <StarLayer count={Math.round(total * 0.15)} k={1.1} rate={0.0017} size={2.6} reduced={reduced} />
    </>
  )
}

const NEBULAE = [
  { angle: 2.45, y: -430, scale: 1500, opacity: 0.34, spin: 0.004, drift: 40 },
  { angle: 2.95, y: -150, scale: 1250, opacity: 0.3, spin: -0.005, drift: 55 },
  { angle: 3.4, y: -520, scale: 1700, opacity: 0.3, spin: 0.003, drift: 35 },
  { angle: 3.85, y: -260, scale: 1300, opacity: 0.32, spin: -0.004, drift: 50 },
  { angle: 4.3, y: -60, scale: 1450, opacity: 0.26, spin: 0.005, drift: 45 },
  { angle: 4.7, y: -400, scale: 1600, opacity: 0.3, spin: -0.003, drift: 38 },
]

export function Nebulae({ textures, reduced }: { textures: THREE.Texture[]; reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const sprites = useRef<(THREE.Sprite | null)[]>([])
  useFrame(() => {
    if (reduced) return
    if (group.current) group.current.position.y = sim.scrollY * 0.05
    NEBULAE.forEach((n, i) => {
      const s = sprites.current[i]
      if (!s) return
      ;(s.material as THREE.SpriteMaterial).rotation = i + sim.t * n.spin
      const a = n.angle + Math.sin(sim.t * 0.012 + i) * 0.035
      s.position.set(Math.sin(a) * 1500 + Math.sin(sim.t * 0.02 + i * 2) * n.drift, n.y, Math.cos(a) * 1500)
    })
  })
  return (
    <group ref={group}>
      {NEBULAE.map((n, i) => (
        <sprite
          key={i}
          ref={(el) => { sprites.current[i] = el }}
          position={[Math.sin(n.angle) * 1500, n.y, Math.cos(n.angle) * 1500]}
          scale={[n.scale, n.scale, 1]}
          renderOrder={-8}
        >
          <spriteMaterial key={textures[i] ? 'tex' : 'none'} map={textures[i] ?? null} opacity={textures[i] ? n.opacity : 0} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  )
}

export function ShootingStars({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { camera, size } = useThree()
  const trail = useMemo(() => makeTrailTexture(), [])
  useEffect(() => () => trail.dispose(), [trail])
  const slots = useRef(
    Array.from({ length: 3 }, (_, i) => ({ mesh: null as THREE.Mesh | null, active: false, t: 0, life: 1, wait: 2 + i * 2.5, x: 0, y: 0, dx: 0, dy: 0, len: 30 })),
  )

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    if (reduced) return
    const dt = Math.min(delta, 0.1) * SPEED
    const hide = journey.warp > 0.05
    const cam = camera as THREE.PerspectiveCamera
    const halfH = 200 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const halfW = halfH * (size.width / size.height)
    for (const s of slots.current) {
      if (!s.mesh) continue
      const mat = s.mesh.material as THREE.MeshBasicMaterial
      if (!s.active) {
        s.mesh.visible = false
        s.wait -= dt
        if (s.wait <= 0 && !hide) {
          const dir = Math.random() < 0.5 ? -1 : 1
          const ang = 0.35 + Math.random() * 0.3
          s.dx = Math.cos(ang) * dir
          s.dy = -Math.sin(ang)
          s.x = (Math.random() * 1.4 - 0.7) * halfW
          s.y = (0.15 + Math.random() * 0.8) * halfH
          s.len = 26 + Math.random() * 26
          s.t = 0
          s.life = 0.8 + Math.random() * 0.5
          s.active = true
          s.mesh.rotation.z = Math.atan2(s.dy, s.dx)
          s.mesh.scale.set(s.len, 1.1, 1)
        }
        continue
      }
      s.t += dt
      const k = s.t / s.life
      if (k >= 1 || hide) {
        s.active = false
        s.wait = 3 + Math.random() * 6
        s.mesh.visible = false
        continue
      }
      const speed = 190
      s.x += s.dx * speed * dt
      s.y += s.dy * speed * dt
      s.mesh.visible = true
      s.mesh.position.set(s.x - s.dx * s.len * 0.5, s.y - s.dy * s.len * 0.5, -200)
      mat.opacity = Math.pow(Math.sin(Math.PI * k), 0.8) * 0.95
    }
  })
  return (
    <group ref={group}>
      {slots.current.map((s, i) => (
        <mesh key={i} ref={(m) => { s.mesh = m }} visible={false} renderOrder={-3}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={trail} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/* =====================================================================
   Space-warp: light streaks + glowing particles rushing past the camera
===================================================================== */
const DEPTH = 240
const warpLineVert = /* glsl */ `
attribute float aEnd; attribute float aSeed; attribute vec3 aColor;
uniform float uTravel; uniform float uWarp;
varying vec3 vColor; varying float vAlpha;
void main() {
  float prog = fract(position.z + uTravel * (0.35 + aSeed * 0.9));
  float z = -${DEPTH.toFixed(1)} * (1.0 - prog);
  z -= aEnd * (14.0 + 80.0 * aSeed) * uWarp;
  vAlpha = uWarp * smoothstep(0.0, 0.12, prog) * (1.0 - smoothstep(0.88, 1.0, prog)) * (1.0 - aEnd * 0.96);
  vColor = mix(aColor, vec3(1.0), (1.0 - aEnd) * 0.6);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y, z, 1.0);
}`
const warpLineFrag = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main() { gl_FragColor = vec4(vColor, vAlpha); }`
const warpPointVert = /* glsl */ `
attribute float aSeed; attribute vec3 aColor;
uniform float uTravel; uniform float uWarp; uniform float uPR;
varying vec3 vColor; varying float vAlpha;
void main() {
  float prog = fract(position.z + uTravel * (0.18 + aSeed * 0.6));
  vec4 mv = modelViewMatrix * vec4(position.x, position.y, -${DEPTH.toFixed(1)} * (1.0 - prog), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((2.0 + 5.0 * aSeed) * uPR * (70.0 / max(-mv.z, 1.0)), 1.0, 16.0 * uPR);
  vAlpha = uWarp * smoothstep(0.0, 0.1, prog) * (1.0 - smoothstep(0.85, 1.0, prog));
  vColor = aColor;
}`
const warpPointFrag = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor, a * a * vAlpha);
}`
const WARP_COLORS: [number, number, number][] = [[0.35, 0.55, 1], [0.65, 0.4, 1], [0.4, 0.9, 1], [1, 1, 1], [0.5, 0.45, 1]]

export function WarpEffect({ mobile, reduced }: CommonProps) {
  const group = useRef<THREE.Group>(null)
  const { camera, gl } = useThree()
  const streaks = mobile ? 420 : 900
  const sparks = mobile ? 360 : 800

  const built = useMemo(() => {
    const radial = (): [number, number] => {
      const r = 2.5 + Math.pow(Math.random(), 0.6) * 62
      const t = Math.random() * Math.PI * 2
      return [r * Math.cos(t), r * Math.sin(t)]
    }
    // streaks: two vertices (head, tail) per streak
    const lp = new Float32Array(streaks * 2 * 3)
    const lc = new Float32Array(streaks * 2 * 3)
    const le = new Float32Array(streaks * 2)
    const ls = new Float32Array(streaks * 2)
    for (let i = 0; i < streaks; i++) {
      const [x, y] = radial()
      const phase = Math.random()
      const seed = Math.random()
      const c = WARP_COLORS[Math.floor(Math.random() * WARP_COLORS.length)]
      for (let e = 0; e < 2; e++) {
        const o = i * 2 + e
        lp.set([x, y, phase], o * 3)
        lc.set(c, o * 3)
        le[o] = e
        ls[o] = seed
      }
    }
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3))
    lg.setAttribute('aColor', new THREE.BufferAttribute(lc, 3))
    lg.setAttribute('aEnd', new THREE.BufferAttribute(le, 1))
    lg.setAttribute('aSeed', new THREE.BufferAttribute(ls, 1))

    const pp = new Float32Array(sparks * 3)
    const pc = new Float32Array(sparks * 3)
    const ps = new Float32Array(sparks)
    for (let i = 0; i < sparks; i++) {
      const [x, y] = radial()
      pp.set([x * 0.8, y * 0.8, Math.random()], i * 3)
      pc.set(WARP_COLORS[Math.floor(Math.random() * WARP_COLORS.length)], i * 3)
      ps[i] = Math.random()
    }
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
    pg.setAttribute('aColor', new THREE.BufferAttribute(pc, 3))
    pg.setAttribute('aSeed', new THREE.BufferAttribute(ps, 1))
    return { lg, pg, uniforms: { uTravel: { value: 0 }, uWarp: { value: 0 }, uPR: { value: 1 } } }
  }, [streaks, sparks])
  useEffect(() => () => { built.lg.dispose(); built.pg.dispose() }, [built])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const w = reduced ? 0 : journey.warp
    g.visible = w > 0.01
    if (!g.visible) return
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    built.uniforms.uWarp.value = w
    built.uniforms.uTravel.value += Math.min(delta, 0.1) * (0.12 + 1.5 * w)
    built.uniforms.uPR.value = gl.getPixelRatio()
  })

  return (
    <group ref={group} visible={false}>
      <lineSegments geometry={built.lg} frustumCulled={false} renderOrder={20}>
        <shaderMaterial uniforms={built.uniforms} vertexShader={warpLineVert} fragmentShader={warpLineFrag} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <points geometry={built.pg} frustumCulled={false} renderOrder={21}>
        <shaderMaterial uniforms={built.uniforms} vertexShader={warpPointVert} fragmentShader={warpPointFrag} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  )
}
