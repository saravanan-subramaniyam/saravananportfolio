import Section from './Section'
import { skills } from '../data/profile'

type Item = (typeof skills)[number]

function Glyph({ s, size }: { s: Item; size: number }) {
  const Icon = s.icon
  const L = s.lucide
  return Icon ? <Icon size={size} aria-hidden /> : L ? <L size={size} aria-hidden /> : null
}

export default function Skills() {
  const n = skills.length
  return (
    <Section id="skills" title="Technical skills" intro="Tools I use to design, automate and report on tests.">
      {/* Phones: original grid */}
      <ul className="grid grid-cols-2 gap-4 md:hidden">
        {skills.map((s) => (
          <li key={s.name} className="skill-card group rounded-2xl p-5 hover:-translate-y-1">
            <span className="skill-icon"><Glyph s={s} size={28} /></span>
            <h3 className="mt-4 text-base font-bold">{s.name}</h3>
            <p className="mt-1 text-sm text-zinc-200">{s.note}</p>
          </li>
        ))}
      </ul>

      {/* Tablet / desktop: tools orbit in a circle */}
      <div className="orbit-wrap relative mx-auto hidden aspect-square w-full max-w-[640px] md:block">
        <div aria-hidden className="absolute inset-[10%] rounded-full border border-dashed border-white/[0.07]" />
        <div aria-hidden className="absolute inset-[27%] rounded-full border border-white/[0.04]" />
        <ul className="orbit-ring absolute inset-0">
          {skills.map((s, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2
            return (
              <li key={s.name} className="absolute" style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%`, transform: 'translate(-50%, -50%)' }}>
                <div className="orbit-node">
                  <div className="skill-card group relative flex w-[7.6rem] flex-col items-center rounded-2xl px-2 py-3 text-center hover:scale-110 focus-within:scale-110">
                    <span className="skill-icon"><Glyph s={s} size={24} /></span>
                    <h3 className="mt-2 text-xs font-bold leading-tight text-white">{s.name}</h3>
                    <p className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 w-48 -translate-x-1/2 rounded-lg border border-violet-400/30 bg-black/90 px-2.5 py-1.5 text-xs text-zinc-100 opacity-0 backdrop-blur transition group-hover:opacity-100">{s.note}</p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}
