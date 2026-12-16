import type { Object3D } from 'three'
import { BODIES } from './planets'

/** Global animation speed multiplier (orbits, spins, nebula drift, shooting stars). */
export const SPEED = 1.5

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt))
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

/** Shared mutable simulation state (read every frame, never triggers React renders). */
export const sim = {
  t: 0, // simulation time in seconds (already scaled by SPEED)
  scrollY: 0, // smoothed scroll position in px
  s: 0, // smoothed page progress 0..1 (drives the camera journey)
  maxScroll: 1,
  mx: 0, // smoothed mouse -1..1
  my: 0,
}

/** Section-to-section transition state, driven by journey.ts. */
export const journey = {
  active: false,
  p: 0,
  warp: 0, // 0..1 intensity of the space-warp
  dir: 1,
  start: 0,
  sFrom: 0,
  sTo: 0,
  targetY: 0,
  hash: '',
  id: '',
  jumped: false,
}

export const pointer = { nx: 0, ny: 0, x: 0, y: 0, allowed: false, type: 'mouse', touchUntil: 0 }
export const hover = { index: -1 }

/** Registry of interactive bodies: index 0 = Sun, 1..8 = planets. */
export const bodies: { obj: Object3D | null; radius: number }[] = BODIES.map((b) => ({ obj: null, radius: b.radius }))
