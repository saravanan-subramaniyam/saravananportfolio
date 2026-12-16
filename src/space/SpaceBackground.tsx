import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { BODIES } from './planets'
import { pointer } from './config'
import { installNavInterceptor } from './journey'
import { makeNebulaTexture, makePlanetTexture, makeRingTexture } from './textures'
import { Interaction, Nebulae, RenderGate, Rig, ShootingStars, SolarSystem, Stars, WarpEffect, type Assets } from './Scene'

/* ---------- helpers ---------- */
function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false))
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/** Elements that should never trigger planet tooltips (text, cards, links, buttons...). */
const BLOCK = 'a,button,input,textarea,select,label,summary,h1,h2,h3,h4,h5,h6,p,li,dt,dd,article,nav,header,footer,figure,video,img,svg,[role="button"],[class*="rounded-"],[class*="bg-panel"]'
const isOpenSpace = (t: EventTarget | null) => t instanceof Element && !t.closest(BLOCK)

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[space] 3D background disabled:', err)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Builds the procedural textures one at a time so the page never stalls on load. */
function useAssets(mobile: boolean): Assets {
  const [assets, setAssets] = useState<Assets>({ planets: {}, nebulae: [] })
  useEffect(() => {
    let cancelled = false
    const created: THREE.Texture[] = []
    const w = mobile ? 256 : 384
    const tick = () => new Promise<void>((r) => window.setTimeout(r, 30))
    const run = async () => {
      await tick()
      for (const p of ['Earth', 'Jupiter', 'Saturn', 'Mars', 'Venus', 'Mercury', 'Uranus', 'Neptune']) {
        if (cancelled) return
        const t = makePlanetTexture(p, w, w / 2)
        created.push(t.map)
        if (t.bump) created.push(t.bump)
        setAssets((a) => ({ ...a, planets: { ...a.planets, [p]: t } }))
        await tick()
      }
      if (cancelled) return
      const ring = makeRingTexture()
      created.push(ring)
      setAssets((a) => ({ ...a, ring }))
      const colors: [number, number, number][] = [[50, 90, 255], [140, 70, 255], [70, 60, 200], [40, 130, 220], [170, 60, 210], [60, 80, 230]]
      const neb: THREE.Texture[] = []
      for (let i = 0; i < colors.length; i++) {
        await tick()
        if (cancelled) return
        const t = makeNebulaTexture(colors[i], i + 1, mobile ? 160 : 224)
        created.push(t)
        neb.push(t)
        setAssets((a) => ({ ...a, nebulae: [...neb] }))
      }
    }
    void run()
    return () => {
      cancelled = true
      created.forEach((t) => t.dispose())
    }
  }, [mobile])
  return assets
}

/* ---------- component ---------- */
export default function SpaceBackground() {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const mobile = useMediaQuery('(max-width: 767px)')
  const [webgl] = useState(hasWebGL)
  const assets = useAssets(mobile)
  const [shown, setShown] = useState(0)
  const [hovering, setHovering] = useState(false)
  const tip = useRef<HTMLDivElement>(null)

  const onHover = useCallback((i: number) => {
    setHovering(i >= 0)
    if (i >= 0) setShown(i)
  }, [])

  // Pointer tracking (the canvas sits behind the page, so listen on the window) + tooltip placement.
  useEffect(() => {
    if (!webgl || reduced) return
    let clearTouch = 0
    const move = (e: PointerEvent) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.nx = (e.clientX / window.innerWidth) * 2 - 1
      pointer.ny = -((e.clientY / window.innerHeight) * 2 - 1)
      pointer.type = e.pointerType === 'mouse' || e.pointerType === 'pen' ? 'mouse' : 'touch'
      pointer.allowed = isOpenSpace(e.target)
      if (e.pointerType === 'touch') {
        pointer.touchUntil = performance.now() + 2600
        window.clearTimeout(clearTouch)
        clearTouch = window.setTimeout(() => (pointer.allowed = false), 2700)
      }
      const el = tip.current
      if (el) {
        const flip = e.clientX + 260 > window.innerWidth
        const x = flip ? e.clientX - 252 : e.clientX + 16
        const y = Math.min(e.clientY + 18, window.innerHeight - 90)
        el.style.transform = `translate3d(${Math.max(8, x)}px, ${Math.max(8, y)}px, 0)`
      }
    }
    const leave = () => {
      pointer.allowed = false
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.clearTimeout(clearTouch)
      pointer.allowed = false
    }
  }, [webgl, reduced])

  // Cinematic section transitions (skipped entirely for reduced motion: native anchors take over).
  useEffect(() => {
    if (!webgl || reduced) return
    return installNavInterceptor()
  }, [webgl, reduced])

  if (!webgl) return null
  const body = BODIES[shown]

  return (
    <>
      <div id="space-canvas" aria-hidden="true" className="space-canvas pointer-events-none fixed left-0 top-0 w-screen" style={{ zIndex: -1, opacity: 0.84 }}>
        <Boundary>
          <Canvas
            frameloop={reduced ? 'demand' : 'always'}
            dpr={[1, mobile ? 1.5 : 1.75]}
            gl={{ antialias: !mobile, powerPreference: 'high-performance' }}
            camera={{ fov: 46, near: 0.1, far: 6000, position: [-57, 40, 92] }}
          >
            <color attach="background" args={['#04050c']} />
            <Rig reduced={reduced} />
            <Interaction onHover={onHover} reduced={reduced} />
            <Nebulae textures={assets.nebulae} reduced={reduced} />
            <Stars mobile={mobile} reduced={reduced} />
            <ShootingStars reduced={reduced} />
            <SolarSystem assets={assets} reduced={reduced} mobile={mobile} />
            <WarpEffect mobile={mobile} reduced={reduced} />
            <RenderGate reduced={reduced} />
          </Canvas>
        </Boundary>
      </div>

      {/* Warp vignette + flash, shown only while travelling between sections */}
      <div id="warp-overlay" aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" style={{ opacity: 0, background: 'radial-gradient(ellipse at center, rgba(90,110,255,0) 0%, rgba(50,30,140,0.28) 55%, rgba(4,4,14,0.78) 100%)' }} />
      <div id="warp-flash" aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" style={{ opacity: 0, background: 'radial-gradient(circle at center, rgba(200,215,255,0.85) 0%, rgba(140,110,255,0.25) 28%, rgba(0,0,0,0) 60%)' }} />

      {/* Planet tooltip */}
      <div ref={tip} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-[45] w-60 transition-opacity duration-200 ${hovering ? 'opacity-100' : 'opacity-0'}`} style={{ transform: 'translate3d(-9999px,-9999px,0)' }}>
        <div className={`rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 shadow-lg shadow-violet-950/40 backdrop-blur-md transition duration-200 ${hovering ? 'scale-100' : 'scale-95'}`}>
          <p className="font-display text-sm font-semibold text-white">{body.name}</p>
          <p className="mt-0.5 text-xs leading-snug text-zinc-300">{body.fact}</p>
          <p className="mt-1 text-[11px] text-violet-300">{body.meta}</p>
        </div>
      </div>
    </>
  )
}


