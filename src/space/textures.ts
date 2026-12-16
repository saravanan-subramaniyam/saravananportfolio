import * as THREE from 'three'
import { clamp } from './config'

/* ---------- tiny seeded 3D value noise (seamless when sampled on a sphere) ---------- */
function hash3(x: number, y: number, z: number): number {
  let n = (x * 374761393 + y * 668265263 + z * 1274126177) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
const fade = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi)
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz)
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  )
}

export function fbm3(x: number, y: number, z: number, oct = 5): number {
  let a = 0.5, s = 0, f = 1, norm = 0
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f + i * 17.3, y * f + i * 5.1, z * f + i * 9.7)
    norm += a
    a *= 0.5
    f *= 2.03
  }
  return s / norm
}

type RGB = [number, number, number]
const mixC = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const smoothstep = (e0: number, e1: number, x: number) => fade(clamp((x - e0) / (e1 - e0)))
const ramp = (stops: RGB[], t: number): RGB => {
  const f = clamp(t) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(f))
  return mixC(stops[i], stops[i + 1], f - i)
}
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

type Sample = { x: number; y: number; z: number; lon: number; lat: number }
type Painter = (s: Sample) => { c: RGB; h: number }

const painters: Record<string, Painter> = {
  Mercury: ({ x, y, z }) => {
    const n = fbm3(x * 3, y * 3, z * 3, 5)
    const n2 = fbm3(x * 11 + 4, y * 11, z * 11, 3)
    const ridge = 1 - Math.abs(noise3(x * 7, y * 7, z * 7) * 2 - 1)
    const v = 0.5 * n + 0.3 * n2 + 0.2 * ridge
    const k = 0.45 + v * 0.85
    return { c: [150 * k, 142 * k, 134 * k], h: v }
  },
  Venus: ({ x, y, z }) => {
    const w = fbm3(x * 1.4, y * 1.4, z * 1.4, 3)
    const n = fbm3(x * 2.4 + w * 2.6, y * 2.4 + w * 1.2, z * 2.4 - w * 2.6, 5)
    return { c: mixC([196, 138, 70], [248, 228, 168], smoothstep(0.3, 0.75, n)), h: n }
  },
  Earth: ({ x, y, z, lat }) => {
    const h = fbm3(x * 1.7 + 3, y * 1.7, z * 1.7, 5)
    const sea = 0.54
    let c: RGB
    let bump = 0
    if (h < sea) {
      c = mixC([40, 112, 186], [8, 30, 88], smoothstep(0, 0.7, (sea - h) / sea))
    } else {
      const e = (h - sea) / (1 - sea)
      c = e < 0.22 ? mixC([58, 122, 58], [118, 138, 62], e / 0.22) : e < 0.5 ? mixC([118, 138, 62], [138, 108, 74], (e - 0.22) / 0.28) : mixC([138, 108, 74], [224, 224, 224], (e - 0.5) / 0.5)
      bump = 0.35 + e
    }
    const ice = smoothstep(1.12, 1.3, Math.abs(lat) + (fbm3(x * 5, y * 5, z * 5, 3) - 0.5) * 0.25)
    c = mixC(c, [240, 246, 250], ice)
    const cl = smoothstep(0.54, 0.74, fbm3(x * 3.2 + 10, y * 3.6, z * 3.2, 5))
    c = mixC(c, [255, 255, 255], cl * 0.85)
    return { c, h: bump }
  },
  Mars: ({ x, y, z, lat }) => {
    const n = fbm3(x * 2.2, y * 2.2, z * 2.2, 5)
    const fine = fbm3(x * 9, y * 9, z * 9, 3)
    let c = mixC([118, 62, 40], [206, 122, 74], n * 0.8 + fine * 0.2)
    c = mixC(c, [80, 50, 40], smoothstep(0.55, 0.72, fbm3(x * 1.3 + 7, y * 1.3, z * 1.3, 4)) * 0.6)
    c = mixC(c, [242, 242, 246], smoothstep(1.3, 1.42, Math.abs(lat) + (n - 0.5) * 0.12))
    return { c, h: n * 0.7 + fine * 0.3 }
  },
  Jupiter: ({ x, y, z, lat, lon }) => {
    const warp = fbm3(x * 2, y * 7, z * 2, 4)
    const band = 0.5 + 0.5 * Math.sin(lat * 15 + warp * 4.2)
    const fine = fbm3(x * 6, y * 16, z * 6, 4)
    const t = clamp(band * 0.7 + (fine - 0.5) * 0.7 + 0.15)
    let c = ramp([[146, 98, 68], [196, 140, 95], [232, 212, 180], [246, 238, 218]], t)
    const dx = wrapPi(lon - 2.4) / 0.3
    const dy = (lat + 0.33) / 0.12
    const d = dx * dx + dy * dy
    if (d < 1) c = mixC(c, [188, 78, 54], Math.sqrt(1 - d) * 0.85)
    return { c, h: t }
  },
  Saturn: ({ x, y, z, lat }) => {
    const warp = fbm3(x * 2, y * 6, z * 2, 3)
    const band = 0.5 + 0.5 * Math.sin(lat * 11 + warp * 3)
    const fine = fbm3(x * 4, y * 12, z * 4, 3)
    const t = clamp(band * 0.65 + (fine - 0.5) * 0.5 + 0.2)
    return { c: ramp([[186, 156, 108], [226, 204, 150], [242, 230, 192]], t), h: t }
  },
  Uranus: ({ x, y, z, lat }) => {
    const warp = fbm3(x * 2, y * 4, z * 2, 3)
    const t = clamp(0.5 + 0.25 * Math.sin(lat * 9 + warp * 2) + (warp - 0.5) * 0.3)
    return { c: mixC([122, 192, 208], [178, 232, 238], t), h: t }
  },
  Neptune: ({ x, y, z, lat, lon }) => {
    const warp = fbm3(x * 2.4, y * 6, z * 2.4, 4)
    const t = clamp(0.5 + 0.3 * Math.sin(lat * 10 + warp * 3) + (warp - 0.5) * 0.4)
    let c = ramp([[36, 64, 168], [60, 104, 216], [118, 156, 238]], t)
    const dx = wrapPi(lon - 1.0) / 0.3
    const dy = (lat + 0.35) / 0.14
    const d = dx * dx + dy * dy
    if (d < 1) c = mixC(c, [22, 40, 112], Math.sqrt(1 - d) * 0.8)
    return { c, h: t }
  },
}

export type PlanetTexture = { map: THREE.CanvasTexture; bump?: THREE.CanvasTexture }

const ROCKY = new Set(['Mercury', 'Venus', 'Earth', 'Mars'])

export function makePlanetTexture(name: string, w: number, h: number): PlanetTexture {
  const paint = painters[name]
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = w
  colorCanvas.height = h
  const ctx = colorCanvas.getContext('2d')!
  const img = ctx.createImageData(w, h)
  const rocky = ROCKY.has(name)
  let bumpCanvas: HTMLCanvasElement | undefined
  let bumpImg: ImageData | undefined
  if (rocky) {
    bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = w
    bumpCanvas.height = h
    bumpImg = bumpCanvas.getContext('2d')!.createImageData(w, h)
  }
  for (let py = 0; py < h; py++) {
    const lat = (0.5 - (py + 0.5) / h) * Math.PI
    const cl = Math.cos(lat), sl = Math.sin(lat)
    for (let px = 0; px < w; px++) {
      const lon = ((px + 0.5) / w) * Math.PI * 2
      const { c, h: bh } = paint({ x: cl * Math.cos(lon), y: sl, z: cl * Math.sin(lon), lon: lon - Math.PI, lat })
      const i = (py * w + px) * 4
      img.data[i] = c[0]
      img.data[i + 1] = c[1]
      img.data[i + 2] = c[2]
      img.data[i + 3] = 255
      if (bumpImg) {
        const v = clamp(bh) * 255
        bumpImg.data[i] = bumpImg.data[i + 1] = bumpImg.data[i + 2] = v
        bumpImg.data[i + 3] = 255
      }
    }
  }
  ctx.putImageData(img, 0, 0)
  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  let bump: THREE.CanvasTexture | undefined
  if (bumpCanvas && bumpImg) {
    bumpCanvas.getContext('2d')!.putImageData(bumpImg, 0, 0)
    bump = new THREE.CanvasTexture(bumpCanvas)
  }
  return { map, bump }
}

/** Radial strip for Saturn's rings (C ring, bright B ring, Cassini division, A ring, Encke gap). */
export function makeRingTexture(): THREE.CanvasTexture {
  const w = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = 4
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(w, 4)
  for (let x = 0; x < w; x++) {
    const t = x / (w - 1)
    let a: number
    if (t < 0.1) a = 0.08 + t * 1.5
    else if (t < 0.14) a = 0.25
    else if (t < 0.5) a = 0.78 + 0.2 * Math.sin(t * 40)
    else if (t < 0.56) a = 0.06
    else if (t < 0.82) a = 0.62 + 0.1 * Math.sin(t * 55)
    else if (t < 0.835) a = 0.12
    else if (t < 0.95) a = 0.5
    else a = 0.5 * (1 - (t - 0.95) / 0.05)
    const grain = 0.75 + 0.25 * noise3(t * 160, 3.3, 1.1) + 0.1 * Math.sin(t * 380)
    const k = clamp(grain)
    for (let y = 0; y < 4; y++) {
      const i = (y * w + x) * 4
      img.data[i] = 226 * k
      img.data[i + 1] = 204 * k
      img.data[i + 2] = 166 * k
      img.data[i + 3] = clamp(a * (0.6 + 0.4 * k)) * 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Soft radial gradient used for glows, halos and shooting-star heads. */
export function makeRadialTexture(stops: [number, string][], size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([o, c]) => g.addColorStop(o, c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Horizontal fade used for shooting-star trails: transparent tail, bright head on the right. */
export function makeTrailTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 16
  const ctx = canvas.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 256, 0)
  g.addColorStop(0, 'rgba(140,170,255,0)')
  g.addColorStop(0.7, 'rgba(190,200,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,1)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 16)
  const v = ctx.createLinearGradient(0, 0, 0, 16)
  v.addColorStop(0, 'rgba(0,0,0,1)')
  v.addColorStop(0.5, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 256, 16)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Soft cloud sprite for the slowly drifting nebulae. */
export function makeNebulaTexture(rgb: RGB, seed: number, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = (px / (size - 1)) * 2 - 1
      const dy = (py / (size - 1)) * 2 - 1
      const r = Math.hypot(dx, dy)
      const fall = Math.pow(smoothstep(1, 0.1, r), 1.6)
      const n = fbm3(px / 52 + seed * 11, py / 52 + seed * 7, seed * 3.7, 5)
      const a = clamp((n - 0.32) * 2.2) * fall
      const k = 0.6 + 0.6 * n
      const i = (py * size + px) * 4
      img.data[i] = Math.min(255, rgb[0] * k)
      img.data[i + 1] = Math.min(255, rgb[1] * k)
      img.data[i + 2] = Math.min(255, rgb[2] * k)
      img.data[i + 3] = a * 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
