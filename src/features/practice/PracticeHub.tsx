import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpenText, Ear, MessageCircle, PenLine, type LucideIcon } from 'lucide-react'
import { db } from '../../db/db'
import type { Skill } from '../../db/types'
import { DAY } from '../../lib/date'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

const SKILLS: { key: Skill; to: string; icon: LucideIcon }[] = [
  { key: 'listening', to: '/luyen/nghe', icon: Ear },
  { key: 'speaking', to: '/luyen/noi', icon: MessageCircle },
  { key: 'reading', to: '/luyen/doc', icon: BookOpenText },
  { key: 'writing', to: '/luyen/viet', icon: PenLine },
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
      <div className="grid gap-4 sm:grid-cols-2">
        {SKILLS.map(({ key, to, icon: Icon }) => {
          const a = acc?.[key]
          return (
            <Link key={key} to={to} className="card transition hover:-translate-y-0.5 hover:border-brand-200" data-testid={`skill-${key}`}>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-stone-800 dark:text-brand-300">
                  <Icon size={22} aria-hidden />
                </span>
                <h2 className="text-lg font-bold">{t.skills[key].name}</h2>
              </div>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{t.skills[key].desc}</p>
              <p className="mt-2 text-xs text-stone-500">{a && a.total ? t.accuracy(Math.round((a.correct / a.total) * 100), a.total) : t.noData}</p>
            </Link>
          )
        })}
      </div>
    </>
  )
}
