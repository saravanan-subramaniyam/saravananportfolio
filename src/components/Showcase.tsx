import { ExternalLink } from 'lucide-react'
import Section from './Section'
import { showcase } from '../data/profile'

export default function Showcase() {
  return (
    <Section id="showcase" title="Automation testing showcase" intro="The building blocks of the frameworks I work with.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {showcase.map(({ title, text, github, icon: Icon }) => (
          <div key={title} className="rounded-2xl border border-line bg-gradient-to-b from-white/[0.04] to-transparent p-6">
            <Icon size={24} className="text-blue-300" aria-hidden />
            <h3 className="mt-4 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-zinc-200">{text}</p>
            {github && (
              <a href={github} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-violet-300 hover:text-white">
                View on GitHub <ExternalLink size={14} aria-hidden />
              </a>
            )}
          </div>
        ))}
      </div>
    </Section>
  )
}
