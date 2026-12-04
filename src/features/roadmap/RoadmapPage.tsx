import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, Circle, CircleDot, Star } from 'lucide-react'
import { db } from '../../db/db'
import { listLessons } from '../../content'
import { lessonPath } from '../../db/progress'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

export function RoadmapPage() {
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? []
  const byId = new Map(progress.map((p) => [p.lessonId, p]))

  return (
    <>
      <PageHeader title={vi.roadmap.title}>{vi.roadmap.intro}</PageHeader>
      <ol className="space-y-6">
        {vi.roadmap.stages.map((stage, idx) => {
          const lessons = listLessons(idx)
          return (
            <li key={stage.name} className="card">
              <h2 className="text-lg font-bold">{stage.name}</h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{stage.desc}</p>
              {lessons.length > 0 && (
                <ul className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
                  {lessons.map((l) => {
                    const p = byId.get(l.id)
                    const status = !p ? 'notStarted' : p.mastered ? 'mastered' : p.status
                    const Icon = status === 'mastered' ? Star : status === 'done' ? CheckCircle2 : status === 'inProgress' ? CircleDot : Circle
                    return (
                      <li key={l.id} className="flex items-center gap-3 py-3">
                        <Icon size={20} className={status === 'notStarted' ? 'text-brand-200' : 'text-brand-500'} aria-hidden />
                        <div className="flex-1">
                          <div className="font-medium">
                            {l.title} {l.demo && <span className="ml-1 rounded-full bg-lilac-100 px-2 py-0.5 text-xs font-semibold text-lilac-700">{vi.roadmap.demoTag}</span>}
                          </div>
                          <div className="text-xs text-stone-500">
                            {vi.roadmap.status[status]}
                            {p?.bestScore != null && ` · ${Math.round(p.bestScore * 100)}%`}
                          </div>
                        </div>
                        <Link to={lessonPath(l.id)} className="btn-secondary">
                          {vi.roadmap.open}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
              <p className="mt-3 text-xs text-stone-400">{vi.common.comingSoon(stage.milestone)}</p>
            </li>
          )
        })}
      </ol>
    </>
  )
}
