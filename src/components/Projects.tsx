import Section from './Section'
import { projects } from '../data/profile'
import Highlight from './Highlight'

export default function Projects() {
  return (
    <Section id="projects" title="Projects">
      <div className="grid gap-5 lg:grid-cols-3">
        {projects.map((p) => (
          <article key={p.title} className="glass-card glass-hover flex flex-col rounded-2xl p-6">
            <h3 className="text-xl font-bold">{p.title}</h3>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-zinc-100"><Highlight text={p.description} /></p>
            <h4 className="mt-6 text-sm font-semibold text-white">Testing responsibilities</h4>
            <ul className="mt-2 space-y-1.5 text-[0.95rem] text-zinc-100">
              {p.responsibilities.map((r) => <li key={r} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-400" /><span><Highlight text={r} /></span></li>)}
            </ul>
            <ul className="mt-6 flex flex-wrap gap-2 pt-1">
              {p.tech.map((t) => <li key={t} className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-zinc-50">{t}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </Section>
  )
}
