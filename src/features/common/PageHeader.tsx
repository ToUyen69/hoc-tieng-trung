import type { ReactNode } from 'react'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="flex items-center gap-2 text-[1.75rem] font-bold tracking-tight sm:text-4xl">
        <span>{title}</span>
        <span className="text-xl text-brand-300 sm:text-2xl" aria-hidden>
          ✿
        </span>
      </h1>
      <div className="mt-2 h-1.5 w-14 rounded-full bg-gradient-to-r from-brand-400 via-lilac-400 to-peach-400" aria-hidden />
      {children && <div className="mt-3 max-w-2xl text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">{children}</div>}
    </header>
  )
}
