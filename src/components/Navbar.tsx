import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navLinks, profile } from '../data/profile'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the link of the section currently in view
  useEffect(() => {
    const els = navLinks.map((l) => document.getElementById(l.id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-40% 0px -55% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition duration-300 ${scrolled || open ? 'bg-ink/80 backdrop-blur-md border-b border-line' : 'bg-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8" aria-label="Main">
        <a href="#home" className="font-display text-lg font-semibold text-white">{profile.name}</a>
        <ul className="hidden gap-8 md:flex">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a href={`#${l.id}`} aria-current={active === l.id ? 'true' : undefined} className={`px-5 py-2 rounded-full font-medium transition-all duration-300 ${
  active === l.id
    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
    : 'text-white hover:bg-blue-600 hover:text-white'
}`}>{l.label}</a>
            </li>
          ))}
        </ul>
        <button className="md:hidden text-white" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <ul className="border-t border-line bg-ink/95 px-5 pb-4 md:hidden">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a href={`#${l.id}`} onClick={() => setOpen(false)} aria-current={active === l.id ? 'true' : undefined} className={`px-5 py-2 rounded-full font-medium transition-all duration-300 ${
  active === l.id
    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
    : 'text-white hover:bg-blue-600 hover:text-white'
}`}>{l.label}</a>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
