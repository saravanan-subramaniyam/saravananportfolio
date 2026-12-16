import { Download } from 'lucide-react'
import Section from './Section'
import Button from './Button'
import { profile } from '../data/profile'

export default function Resume() {
  return (
    <Section id="resume" title="Resume">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-gradient-to-br from-violet-500/10 via-panel to-blue-500/10 p-8 sm:flex-row sm:items-center">
        <p className="max-w-lg text-lg text-zinc-300">Read the full summary of my skills, projects and experience as a PDF.</p>
        <Button href={profile.resumeFile} download="Saravanan_S_Resume.pdf"><Download size={16} aria-hidden /> Download Resume</Button>
      </div>
    </Section>
  )
}
