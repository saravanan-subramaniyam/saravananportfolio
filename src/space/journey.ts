import { clamp, journey, mix, sim, smooth } from './config'

/** Total length of a section-to-section journey, in milliseconds. */
const DURATION = 1800
/** Point of the journey (0..1) where the page is scrolled, while the content is fully hidden. */
const JUMP_AT = 0.46
const CANVAS_BASE_OPACITY = 0.84

let els: HTMLElement[] = []
let watchdog: number | undefined

const byId = (id: string) => document.getElementById(id)

function setOverlay(warp: number, p: number, canvasOpacity: number) {
  const overlay = byId('warp-overlay')
  const flash = byId('warp-flash')
  const canvas = byId('space-canvas')
  if (overlay) overlay.style.opacity = String(warp * 0.95)
  if (flash) flash.style.opacity = String(Math.max(0, 1 - Math.abs(p - 0.5) / 0.14) * 0.5)
  if (canvas) canvas.style.opacity = String(canvasOpacity)
}

function jump() {
  if (journey.jumped) return
  journey.jumped = true
  const html = document.documentElement
  const prev = html.style.scrollBehavior
  html.style.scrollBehavior = 'auto'
  window.scrollTo(0, journey.targetY)
  html.style.scrollBehavior = prev
  if (journey.hash && window.location.hash !== journey.hash) window.history.pushState(null, '', journey.hash)
  const target = byId(journey.id)
  if (target) {
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1')
      target.style.outline = 'none'
    }
    target.focus({ preventScroll: true })
  }
}

export function finishJourney() {
  window.clearTimeout(watchdog)
  if (!journey.active) return
  jump()
  journey.active = false
  journey.p = 1
  journey.warp = 0
  els.forEach((e) => {
    e.style.opacity = ''
    e.style.willChange = ''
  })
  setOverlay(0, 1, CANVAS_BASE_OPACITY)
}

export function startJourney(id: string, targetY: number, hash: string) {
  if (journey.active) return
  const html = document.documentElement
  sim.maxScroll = Math.max(1, html.scrollHeight - window.innerHeight)
  journey.active = true
  journey.start = performance.now()
  journey.p = 0
  journey.warp = 0
  journey.jumped = false
  journey.dir = targetY >= window.scrollY ? 1 : -1
  journey.sFrom = sim.s
  journey.sTo = clamp(targetY / sim.maxScroll)
  journey.targetY = targetY
  journey.hash = hash
  journey.id = id
  els = Array.from(document.querySelectorAll<HTMLElement>('main, footer'))
  els.forEach((e) => (e.style.willChange = 'opacity'))
  // Safety net: whatever happens to the render loop, the page is always restored.
  watchdog = window.setTimeout(finishJourney, DURATION + 700)
}

/** Called once per rendered frame by the scene. */
export function updateJourney(now: number) {
  if (!journey.active) return
  const p = clamp((now - journey.start) / DURATION)
  journey.p = p
  if (p >= JUMP_AT) jump()
  journey.warp = smooth(0, 0.4, p) * (1 - smooth(0.6, 1, p))
  const opacity = p < 0.5 ? 1 - smooth(0.04, 0.34, p) : smooth(0.58, 0.9, p)
  els.forEach((e) => (e.style.opacity = String(opacity)))
  setOverlay(journey.warp, p, mix(CANVAS_BASE_OPACITY, 1, journey.warp))
  if (p >= 1) finishJourney()
}

/** Intercepts in-page anchor links (#projects, #contact...) and plays the cinematic transition. */
export function installNavInterceptor(): () => void {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return
    const href = a.getAttribute('href') ?? ''
    if (href.length < 2) return
    let id = href.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      /* keep raw id */
    }
    const el = byId(id)
    if (!el) return
    const html = document.documentElement
    const pad = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0
    const maxY = Math.max(0, html.scrollHeight - window.innerHeight)
    const y = clamp(Math.round(el.getBoundingClientRect().top + window.scrollY - pad), 0, maxY)
    if (Math.abs(y - window.scrollY) < 8) return // already there: let the browser handle it
    e.preventDefault()
    if (journey.active) return
    startJourney(id, y, href)
  }
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
