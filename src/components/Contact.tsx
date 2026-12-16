import { ArrowUpRight, Github, Linkedin, Mail, MapPin, Send } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Section from './Section'
import Button from './Button'
import { profile } from '../data/profile'

type Card = { label: string; value: string; href?: string; icon: LucideIcon; external?: boolean }

const strip = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

export default function Contact() {
  const cards: Card[] = [
    { label: 'Email', value: profile.email, href: profile.email ? `mailto:${profile.email}` : undefined, icon: Mail },
    { label: 'LinkedIn', value: strip(profile.linkedin), href: profile.linkedin || undefined, icon: Linkedin, external: true },
    { label: 'GitHub', value: strip(profile.github), href: profile.github || undefined, icon: Github, external: true },
    { label: 'Location', value: profile.location, icon: MapPin },
  ]

  // Primary action: email first, then LinkedIn. With neither set, it stays on the section.
  const cta = profile.email
    ? { href: `mailto:${profile.email}?subject=Opportunity%20for%20Saravanan%20S`, external: false }
    : profile.linkedin
      ? { href: profile.linkedin, external: true }
      : { href: '#contact', external: false }

  return (
    <Section id="contact" title="Let's Connect" intro="I am open to opportunities in Software Testing, QA Automation, and Java Selenium Automation Testing.">
      <div className="relative">
        <div className="pointer-events-none absolute -top-10 left-1/4 h-56 w-56 rounded-full bg-violet-600/20 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-10 right-1/4 h-56 w-56 rounded-full bg-blue-600/20 blur-[90px]" />

        <ul className="relative grid gap-4 sm:grid-cols-2">
          {cards.map(({ label, value, href, icon: Icon, external }) => {
            const inner = (
              <>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-blue-500/30 text-violet-200 ring-1 ring-white/10 transition duration-300 group-hover:from-violet-500 group-hover:to-blue-500 group-hover:text-white">
                  <Icon size={22} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-zinc-200">{label}</span>
                  <span className={`block truncate text-base ${value ? 'font-medium text-white' : 'text-zinc-300'}`}>
                    {value || 'Link coming soon'}
                  </span>
                </span>
                {href && <ArrowUpRight size={18} aria-hidden className="shrink-0 text-zinc-300 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />}
              </>
            )
            const cls = 'group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl transition duration-300'
            return (
              <li key={label}>
                {href ? (
                  <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})} className={`${cls} hover:-translate-y-1 hover:border-violet-400/50 hover:bg-white/[0.07]`}>
                    {inner}
                  </a>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </li>
            )
          })}
        </ul>

        <div className="relative mt-8">
          <Button href={cta.href} {...(cta.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
            <Send size={16} aria-hidden /> Get In Touch
          </Button>
        </div>
      </div>
    </Section>
  )
}
