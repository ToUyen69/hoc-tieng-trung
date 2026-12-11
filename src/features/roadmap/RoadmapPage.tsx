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

/** Màu và chữ trang trí cho từng giai đoạn */
const STAGE_STYLE = [
  { han: '拼', badge: 'from-peach-400 to-brand-400', bar: 'from-peach-400 to-brand-400', soft: 'from-peach-50' },
  { han: '一', badge: 'from-brand-400 to-brand-600', bar: 'from-brand-400 to-brand-600', soft: 'from-brand-50' },
  { han: '二', badge: 'from-lilac-400 to-lilac-600', bar: 'from-lilac-400 to-lilac-600', soft: 'from-lilac-50' },
  { han: '三', badge: 'from-sky-400 to-lilac-500', bar: 'from-sky-400 to-lilac-500', soft: 'from-sky-50' },
]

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
            <li key={stage.name} className="card overflow-hidden p-0" data-testid={`stage-${idx}`}>
              <div className={`relative flex flex-wrap items-start gap-4 bg-gradient-to-br to-transparent p-5 sm:p-6 ${STAGE_STYLE[idx].soft} dark:from-white/5`}>
                <span className="font-han pointer-events-none absolute -right-2 -top-6 select-none text-[120px] leading-none text-brand-100/70 dark:text-white/5" aria-hidden>
                  {STAGE_STYLE[idx].han}
                </span>
                <span className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br font-display text-xl font-bold text-white shadow-md ${STAGE_STYLE[idx].badge}`}>{idx}</span>
                <div className="relative min-w-0 flex-1">
                  <h2 className="text-xl font-bold">{stage.name}</h2>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{stage.desc}</p>
                  {lessons.length > 0 && (
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2 max-w-xs flex-1 overflow-hidden rounded-full bg-white ring-1 ring-brand-100 dark:bg-white/10 dark:ring-0">
                        <div className={`h-full rounded-full bg-gradient-to-r ${STAGE_STYLE[idx].bar}`} style={{ width: `${(done / lessons.length) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-stone-500">{t.doneCount(done, lessons.length)}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="px-5 pb-4 sm:px-6">
              {idx === 0 && (
                <Link to="/bang-pinyin" className="btn-ghost -ml-2 mt-1 px-2 text-sm">
                  <Table2 size={16} aria-hidden /> {t.pinyinChart}
                </Link>
              )}
              {idx >= 1 && (
                <Link to={idx === 1 ? '/ngu-phap' : `/ngu-phap?cap=${idx}`} className="btn-ghost -ml-2 mt-1 px-2 text-sm" data-testid={`stage-grammar-${idx}`}>
                  <BookOpenCheck size={16} aria-hidden /> {t.grammarLib(idx)}
                </Link>
              )}
              {lessons.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {lessons.map((l, i) => {
                    const p = byId.get(l.id)
                    const unlocked = isUnlocked(lessons, i, byId)
                    const status = !p ? 'notStarted' : p.mastered ? 'mastered' : p.status
                    const Icon = !unlocked && !p ? Lock : status === 'mastered' ? Star : status === 'done' ? CheckCircle2 : status === 'inProgress' ? CircleDot : Circle
                    return (
                      <li key={l.id} className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-brand-50/60 dark:hover:bg-white/5" data-testid={`lesson-${l.id}`}>
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${status === 'mastered' ? 'bg-butter-100 text-butter-700' : status === 'done' ? 'bg-mint-100 text-mint-700' : status === 'inProgress' ? 'bg-brand-100 text-brand-600' : 'bg-stone-100 text-stone-400 dark:bg-white/5'}`}>
                          <Icon size={18} aria-hidden />
                        </span>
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
                <p className="mt-3 text-xs text-stone-400">{vi.common.loading}</p>
              )}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
