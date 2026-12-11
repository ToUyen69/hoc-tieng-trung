import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpenText, Ear, MessageCircle, PenLine, type LucideIcon } from 'lucide-react'
import { db } from '../../db/db'
import type { Skill } from '../../db/types'
import { DAY } from '../../lib/date'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

const SKILLS: { key: Skill; to: string; icon: LucideIcon; han: string; chip: string; glow: string }[] = [
  { key: 'listening', to: '/luyen/nghe', icon: Ear, han: '听', chip: 'bg-sky-100 text-sky-500 dark:bg-sky-700/30 dark:text-sky-200', glow: 'from-sky-100/90 text-sky-200 dark:from-sky-700/20 dark:text-white/5' },
  { key: 'speaking', to: '/luyen/noi', icon: MessageCircle, han: '说', chip: 'bg-peach-100 text-peach-500 dark:bg-peach-700/30 dark:text-peach-200', glow: 'from-peach-100/90 text-peach-200 dark:from-peach-700/20 dark:text-white/5' },
  { key: 'reading', to: '/luyen/doc', icon: BookOpenText, han: '读', chip: 'bg-mint-100 text-mint-500 dark:bg-mint-700/30 dark:text-mint-200', glow: 'from-mint-100/90 text-mint-200 dark:from-mint-700/20 dark:text-white/5' },
  { key: 'writing', to: '/luyen/viet', icon: PenLine, han: '写', chip: 'bg-lilac-100 text-lilac-600 dark:bg-lilac-800/40 dark:text-lilac-200', glow: 'from-lilac-100/90 text-lilac-200 dark:from-lilac-800/30 dark:text-white/5' },
]

/** Tỉ lệ đúng của từng kỹ năng trong 30 ngày gần nhất */
export function useSkillAccuracy(days = 30) {
  return useLiveQuery(async () => {
    const since = Date.now() - days * DAY
    const rows = await db.skillStats.where('at').above(since).toArray()
    const out = {} as Record<Skill, { correct: number; total: number }>
    for (const s of SKILLS) out[s.key] = { correct: 0, total: 0 }
    for (const r of rows) {
      out[r.skill].total++
      if (r.correct) out[r.skill].correct++
    }
    return out
  }, [days])
}

export function PracticeHub() {
  const t = vi.practice
  const acc = useSkillAccuracy()
  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <div className="grid gap-5 sm:grid-cols-2">
        {SKILLS.map(({ key, to, icon: Icon, han, chip, glow }) => {
          const a = acc?.[key]
          const pct = a && a.total ? Math.round((a.correct / a.total) * 100) : null
          return (
            <Link key={key} to={to} className={`card card-hover relative overflow-hidden bg-gradient-to-br to-transparent p-6 ${glow}`} data-testid={`skill-${key}`}>
              <span className="font-han pointer-events-none absolute -bottom-6 -right-2 select-none text-[120px] leading-none" aria-hidden>
                {han}
              </span>
              <div className="relative flex items-center gap-3">
                <span className={`icon-chip ${chip}`}>
                  <Icon size={22} aria-hidden />
                </span>
                <h2 className="text-xl font-bold text-ink dark:text-white">{t.skills[key].name}</h2>
              </div>
              <p className="relative mt-3 max-w-[85%] text-sm leading-relaxed text-stone-600 dark:text-stone-300">{t.skills[key].desc}</p>
              <p className="relative mt-4 inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-stone-600 ring-1 ring-white dark:bg-white/5 dark:text-stone-300 dark:ring-white/5">
                {pct != null ? t.accuracy(pct, a!.total) : t.noData}
              </p>
            </Link>
          )
        })}
      </div>
    </>
  )
}
