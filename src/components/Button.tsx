import type { AnchorHTMLAttributes } from 'react'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: 'primary' | 'ghost' }

export default function Button({ variant = 'primary', className = '', ...rest }: Props) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition duration-300'
  const style =
    variant === 'primary'
      ? 'bg-gradient-to-r from-violet-500 to-blue-500 text-white shadow-lg shadow-violet-900/30 hover:brightness-110'
      : 'border border-white/20 bg-white/5 text-white backdrop-blur hover:border-white/40 hover:bg-white/10'
  return <a className={`${base} ${style} ${className}`} {...rest} />
}
