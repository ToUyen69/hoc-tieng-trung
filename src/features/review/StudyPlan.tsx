import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Target } from 'lucide-react'
import { db } from '../../db/db'
import { computePlan } from '../../lib/srs'
import { dayKey } from '../../lib/date'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'

/** Số từ mới cần học mỗi ngày theo ngày thi, cảnh báo khi chậm */
export function StudyPlan() {
  const t = vi.review
  const s = useSettings()
  // số từ (của các cấp tới cấp định thi) đã có thẻ ôn
  const started = useLiveQuery(async () => {
    const ids = new Set((await db.srsCards.toArray()).map((c) => c.itemId))
    return [...ids].filter((id) => Number(id.match(/^hsk(\d)/)?.[1] ?? 9) <= s.targetLevel).length
  }, [s.targetLevel])
  const plan = computePlan({ examDate: s.examDate, today: dayKey(), target: s.targetLevel, started: started ?? 0, newPerDay: s.newWordsPerDay })

  return (
    <section className="card" data-testid="study-plan">
      <h2 className="mb-2 flex items-center gap-2 font-bold">
        <Target size={18} className="text-brand-500" aria-hidden /> {t.plan}
      </h2>
      {plan.kind === 'noDate' && <p className="text-sm text-stone-600 dark:text-stone-300">{t.planNoDate}</p>}
      {plan.kind === 'passed' && <p className="text-sm">{t.planPassed}</p>}
      {plan.kind === 'plan' && (
        <div className="space-y-1 text-sm">
          <p>{t.planLine(plan.remaining, plan.days, s.targetLevel)}</p>
          <p className="font-semibold">{t.planNeed(plan.perDay)}</p>
          <p className={plan.behind ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'} data-testid="plan-status">
            {plan.behind ? `⚠️ ${t.planBehind(s.newWordsPerDay)}` : t.planOk}
          </p>
        </div>
      )}
      <Link to="/cai-dat" className="btn-ghost mt-2 -ml-2 px-2 text-xs">
        {vi.nav.settings}
      </Link>
    </section>
  )
}
