import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpenCheck, CheckCircle2, Circle, CircleDot, Clock, Lock, Star, Table2 } from 'lucide-react'
import { db } from '../../db/db'
import { listLessons } from '../../content'
import type { LessonMeta } from "../../content/types"
import type { LessonProgress } from '../../db/types'
import { lessonPath } from '../../db/progress'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

/** Bài mở khóa khi là bài đầu tiên của giai đoạn hoặc bài liền trước đã học xong */
export function isUnlocked(lessons: LessonMeta[], idx: number, byId: Map<string, LessonProgress>): boolean {
  if (idx === 0) return true
  const prev = byId.get(lessons[idx - 1].id)
  return !!prev && (prev.status === 'done' || prev.mastered)
}

export function RoadmapPage() {
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? []
  const byId = new Map(progress.map((p) => [p.lessonId, p]))
  const t = vi.roadmap

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <ol className="space-y-6">
        {t.stages.map((stage, idx) => {
          const lessons = listLessons(idx)
          const done = lessons.filter((l) => byId.get(l.id)?.status === 'done').length
          return (
            <li key={stage.name} className="card" data-testid={`stage-${idx}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{stage.name}</h2>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{stage.desc}</p>
                </div>
                {lessons.length > 0 && (
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-stone-800 dark:text-brand-200">
                    {t.doneCount(done, lessons.length)}
                  </span>
                )}
              </div>
              {idx === 0 && (
                <Link to="/bang-pinyin" className="btn-ghost mt-3 -ml-2 px-2 text-sm">
                  <Table2 size={16} aria-hidden /> {t.pinyinChart}
                </Link>
              )}
              {idx >= 1 && (
                <Link to={idx === 1 ? '/ngu-phap' : `/ngu-phap?cap=${idx}`} className="btn-ghost mt-3 -ml-2 px-2 text-sm" data-testid={`stage-grammar-${idx}`}>
                  <BookOpenCheck size={16} aria-hidden /> {t.grammarLib(idx)}
                </Link>
              )}
              {lessons.length > 0 ? (
                <ul className="mt-3 divide-y divide-brand-50 dark:divide-stone-800">
                  {lessons.map((l, i) => {
                    const p = byId.get(l.id)
                    const unlocked = isUnlocked(lessons, i, byId)
                    const status = !p ? 'notStarted' : p.mastered ? 'mastered' : p.status
                    const Icon = !unlocked && !p ? Lock : status === 'mastered' ? Star : status === 'done' ? CheckCircle2 : status === 'inProgress' ? CircleDot : Circle
                    return (
                      <li key={l.id} className="flex items-center gap-3 py-3" data-testid={`lesson-${l.id}`}>
                        <Icon size={20} className={status === 'notStarted' ? 'shrink-0 text-brand-200' : 'shrink-0 text-brand-500'} aria-hidden />
                        <div className="min-w-0 flex-1">
                          <div className={`font-medium ${!unlocked && !p ? 'text-stone-400' : ''}`}>{l.title}</div>
                          {l.desc && <div className="text-sm text-stone-500">{l.desc}</div>}
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-stone-400">
                            <span>{!unlocked && !p ? t.locked : t.status[status]}</span>
                            {p?.bestScore != null && <span>· {Math.round(p.bestScore * 100)}%</span>}
                            {l.words && <span>· {t.wordCount(l.words.length)}</span>}
                            {l.grammar && <span>· {t.grammarCount(l.grammar.length)}</span>}
                            {l.minutes && (
                              <span className="flex items-center gap-0.5">
                                · <Clock size={11} aria-hidden /> {vi.common.minutes(l.minutes)}
                              </span>
                            )}
                          </div>
                        </div>
                        <Link to={lessonPath(l.id)} className={unlocked || p ? 'btn-secondary shrink-0' : 'btn-ghost shrink-0 text-sm'}>
                          {unlocked || p ? (p?.status === 'done' ? t.again : t.open) : t.preview}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-stone-400">{vi.common.comingSoon(stage.milestone)}</p>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
