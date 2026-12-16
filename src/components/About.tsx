import Section from './Section'
import { about } from '../data/profile'
import Highlight from './Highlight'

export default function About() {
  return (
    <Section id="about" title="About me">
      <div className="grid gap-10 lg:grid-cols-[1fr_auto]">
        <div className="glass-text max-w-2xl space-y-5 rounded-3xl p-6 text-lg leading-relaxed text-zinc-50 sm:p-8">
          {about.map((p) => <p key={p}><Highlight text={p} /></p>)}
        </div>
        <dl className="grid grid-cols-2 gap-4 self-start lg:w-72 lg:grid-cols-1">
          {[['2 years', 'Project experience'], ['Manual + automation', 'Testing approach'], ['Java + Selenium', 'Primary stack']].map(([a, b]) => (
            <div key={b} className="glass-card rounded-2xl p-5">
              <dt className="text-sm text-zinc-300">{b}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-white">{a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  )
}
