import { lazy, Suspense } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Skills from './components/Skills'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Showcase from './components/Showcase'
import Resume from './components/Resume'
import Contact from './components/Contact'
import { profile } from './data/profile'

// 3D Solar System background + cinematic section transitions (loaded after first paint)
const SpaceBackground = lazy(() => import('./space/SpaceBackground'))

export default function App() {
  return (
    <>
      <Suspense fallback={null}>
        <SpaceBackground />
      </Suspense>
      <Navbar />
      <main>
        <Hero />
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-40 top-40 h-[32rem] w-[32rem] rounded-full bg-violet-600/10 blur-[120px]" />
          <div className="pointer-events-none absolute -right-40 top-[60rem] h-[32rem] w-[32rem] rounded-full bg-blue-600/10 blur-[120px]" />
          <About />
          <Skills />
          <Experience />
          <Projects />
          <Showcase />
          <Resume />
          <Contact />
        </div>
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-zinc-300">
        © {new Date().getFullYear()} {profile.name}. Software Test Engineer.
      </footer>
    </>
  )
}
