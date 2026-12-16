import { useEffect, useRef } from 'react'
import { profile } from '../data/profile'
import Button from './Button'

export default function Hero() {
  const ref = useRef<HTMLVideoElement>(null)

  // The clip is only 4s: jump back just before the end so the loop has no visible hitch.
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const onTime = () => {
      if (v.duration && v.currentTime >= v.duration - 0.06) v.currentTime = 0
    }
    v.addEventListener('timeupdate', onTime)
    v.play().catch(() => undefined)
    return () => v.removeEventListener('timeupdate', onTime)
  }, [])

  return (
    <section id="home" className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-black">
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover"
        src="/hero.mp4"
        poster="/hero-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-black/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-black/40" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8">
        <p className="animate-rise text-base font-medium tracking-wide text-violet-300 sm:text-lg" style={{ animationDelay: '.1s' }}>
          {profile.name.toUpperCase()}
        </p>
        <h1 className="animate-rise mt-4 text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-7xl lg:text-8xl" style={{ animationDelay: '.3s' }}>
          SOFTWARE TEST
          <br />
          ENGINEER
        </h1>
        <p className="animate-rise mt-6 max-w-xl text-base text-zinc-200 sm:text-xl" style={{ animationDelay: '.5s' }}>
          {profile.subtitle}
        </p>
        <div className="animate-rise mt-10 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '.7s' }}>
          <Button href="#projects">Explore My Work</Button>
          <Button href={profile.resumeFile} download variant="ghost">Download Resume</Button>
        </div>
      </div>
    </section>
  )
}
