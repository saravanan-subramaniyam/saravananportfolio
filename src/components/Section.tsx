import type { ReactNode } from 'react'

type Props = { id: string; title: string; intro?: string; children: ReactNode }

export default function Section({ id, title, intro, children }: Props) {
  return (
    <section id={id} className="relative mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl text-shadow-soft">{title}</h2>
      {intro && <p className="mt-4 max-w-xl text-lg text-zinc-100 text-shadow-soft">{intro}</p>}
      <div className="mt-10">{children}</div>
    </section>
  )
}
