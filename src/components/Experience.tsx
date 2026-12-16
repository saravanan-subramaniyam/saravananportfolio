import Section from './Section'
import { experience as e } from '../data/profile'
import Highlight from './Highlight'

export default function Experience() {
  return (
    <Section id="experience" title="Professional experience">
      <ol className="relative ml-3 border-l border-line pl-8">
        <li className="relative">
          <span className="absolute -left-[41px] top-2 h-4 w-4 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 ring-4 ring-ink" />
          <h3 className="text-2xl font-bold text-shadow-soft">{e.role}</h3>
          <p className="mt-1 font-medium text-violet-200 text-shadow-soft">{e.company}</p>
          <div className="glass-text mt-4 max-w-2xl rounded-2xl p-5 text-zinc-50 sm:p-6">
            <p className="text-lg leading-relaxed"><Highlight text={e.summary} /></p>
          <ul className="mt-4 grid gap-2.5 text-zinc-100">
            {e.points.map((p) => (
              <li key={p} className="flex gap-3"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-blue-400" /><span><Highlight text={p} /></span></li>
            ))}
          </ul>
          </div>
        </li>
      </ol>
    </Section>
  )
}
