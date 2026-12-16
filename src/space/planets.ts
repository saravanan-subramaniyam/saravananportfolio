export type RingSpec = { inner: number; outer: number }

export type PlanetData = {
  name: string
  radius: number
  a: number // semi-major axis
  e: number // eccentricity (slightly exaggerated so every orbit reads as an ellipse)
  incl: number // orbital inclination (rad, exaggerated for depth)
  omega: number // rotation of the ellipse around the Sun (rad)
  T: number // orbital period in seconds at 1x (~ sqrt of the real period, compressed)
  spin: number // rotation speed (rad/s), negative = retrograde
  tilt: number // axial tilt (rad)
  M0: number // starting position on the orbit
  color: string // fallback colour before the texture is ready
  glow: string
  rings?: RingSpec
  fact: string
  meta: string
}

export const PLANETS: PlanetData[] = [
  { name: 'Mercury', radius: 0.75, a: 14, e: 0.206, incl: 0.12, omega: 0.9, T: 25, spin: 0.25, tilt: 0.03, M0: 0.6, color: '#9a928a', glow: '#d8c7b4', fact: 'Smallest planet, closest to the Sun.', meta: '88-day year' },
  { name: 'Venus', radius: 1.25, a: 20, e: 0.03, incl: 0.06, omega: 2.1, T: 41, spin: -0.08, tilt: 3.09, M0: 2.9, color: '#d9b074', glow: '#ffd9a0', fact: 'Hottest planet. It spins backwards.', meta: '225-day year' },
  { name: 'Earth', radius: 1.35, a: 27, e: 0.05, incl: 0.0, omega: 0.4, T: 52, spin: 0.9, tilt: 0.41, M0: 4.1, color: '#2f6fb5', glow: '#6fb2ff', fact: 'Our home, the only known world with life.', meta: '365-day year' },
  { name: 'Mars', radius: 0.95, a: 35, e: 0.094, incl: 0.03, omega: 5.0, T: 71, spin: 0.85, tilt: 0.44, M0: 1.7, color: '#b05a36', glow: '#ff9a6b', fact: 'The Red Planet, home of Olympus Mons.', meta: '687-day year' },
  { name: 'Jupiter', radius: 3.6, a: 52, e: 0.049, incl: 0.02, omega: 1.3, T: 179, spin: 1.8, tilt: 0.05, M0: 5.4, color: '#c8a27c', glow: '#ffd7a8', fact: 'Largest planet, with a storm older than 350 years.', meta: '11.9-year orbit' },
  { name: 'Saturn', radius: 3.0, a: 70, e: 0.057, incl: 0.045, omega: 3.6, T: 282, spin: 1.6, tilt: 0.47, M0: 0.3, color: '#dcc795', glow: '#ffe9b8', rings: { inner: 1.32, outer: 2.35 }, fact: 'Famous for its rings. Less dense than water.', meta: '29.5-year orbit' },
  { name: 'Uranus', radius: 2.1, a: 86, e: 0.046, incl: 0.013, omega: 2.7, T: 477, spin: -1.1, tilt: 1.71, M0: 3.5, color: '#9fdce4', glow: '#aef3ff', fact: 'An ice giant that rolls on its side.', meta: '84-year orbit' },
  { name: 'Neptune', radius: 2.0, a: 100, e: 0.03, incl: 0.03, omega: 5.5, T: 668, spin: 1.2, tilt: 0.49, M0: 2.2, color: '#3f68d0', glow: '#7fa2ff', fact: 'The windiest planet, with supersonic storms.', meta: '165-year orbit' },
]

export const SUN_RADIUS = 7

/** Interactive bodies in registry order: Sun first, then the planets. */
export const BODIES = [
  { name: 'Sun', radius: SUN_RADIUS, fact: 'A star holding 99.86% of the system’s mass.', meta: 'Centre of the system' },
  ...PLANETS.map((p) => ({ name: p.name, radius: p.radius, fact: p.fact, meta: p.meta })),
]
