import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ClipboardCheck, Info } from 'lucide-react'
import { db } from '../../db/db'
import type { HskLevel } from '../../data/types'
import type { MockTestResult } from '../../db/types'
import { formatDateTimeVi } from '../../lib/date'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { EXAM_PLAN, EXAMS_PER_LEVEL, examId, sectionCounts } from './generate'

export const resultPercent = (r: MockTestResult) => {
  const s = Object.values(r.sectionScores)
  const c = s.reduce((a, x) => a + (x?.correct ?? 0), 0)
  const n = s.reduce((a, x) => a + (x?.total ?? 0), 0)
  return n ? Math.round((c / n) * 100) : 0
}

export function structureText(level: HskLevel): string {
  const t = vi.exam
  const parts = Object.entries(sectionCounts(level))
    .filter(([k]) => k !== 'speaking')
    .map(([k, n]) => `${t.skills[k]} ${n}`)
    .join(' · ')
  const p = EXAM_PLAN[level]
  return t.structure(parts, p.minutes) + (p.speaking ? t.speakingExtra(p.speaking.minutes) : '')
}

export function ExamListPage() {
  const t = vi.exam
  const results = useLiveQuery(() => db.mockTests.orderBy('takenAt').reverse().toArray(), []) ?? []

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <p className="mb-4 flex items-start gap-2 rounded-2xl bg-lilac-50 p-3 text-sm text-lilac-900 dark:bg-stone-800 dark:text-lilac-100" data-testid="exam-simulated">
        <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          <b>{t.simulated}.</b> {t.simulatedNote}
        </span>
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {([1, 2, 3] as HskLevel[]).map((level) => (
          <section key={level} className="card" data-testid={`exam-level-${level}`}>
            <h2 className="text-lg font-bold">{t.level(level)}</h2>
            <p className="mt-1 text-sm text-stone-500">{structureText(level)}</p>
            <ul className="mt-3 space-y-2">
              {Array.from({ length: EXAMS_PER_LEVEL }, (_, i) => i + 1).map((no) => {
                const id = examId(level, no)
                const mine = results.filter((r) => r.testId === id)
                const best = mine.length ? Math.max(...mine.map(resultPercent)) : null
                return (
                  <li key={no}>
                    <Link to={`/thi-thu/${id}`} className="flex items-center gap-3 rounded-2xl border-2 border-brand-100 px-3 py-2 hover:border-brand-300 dark:border-stone-700" data-testid={`exam-${id}`}>
                      <ClipboardCheck size={18} className="text-brand-500" aria-hidden />
                      <span className="font-semibold">{t.paper(no)}</span>
                      <span className={`ml-auto text-xs ${best != null && best >= 80 ? 'font-semibold text-emerald-600' : 'text-stone-500'}`}>{best == null ? t.notTaken : t.best(best)}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <section className="card mt-6">
        <h2 className="mb-2 font-bold">{t.history}</h2>
        {results.length === 0 ? (
          <p className="text-sm text-stone-500">{t.noHistory}</p>
        ) : (
          <ul className="divide-y divide-brand-50 text-sm dark:divide-stone-800" data-testid="exam-history">
            {results.slice(0, 10).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <span className="font-semibold">
                  {t.level(r.level)} · {t.paper(Number(r.testId.split('-').pop()))}
                </span>
                <span className="text-stone-500">{formatDateTimeVi(r.takenAt)}</span>
                <span className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(r.sectionScores).map(([k, v]) => (
                    <span key={k} className="rounded-full bg-brand-50 px-2 py-0.5 dark:bg-stone-800">
                      {t.skills[k]} {v ? Math.round((v.correct / v.total) * 100) : 0}%
                    </span>
                  ))}
                </span>
                <span className="ml-auto font-bold">{resultPercent(r)}%</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
