import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { Mochi } from '../common/Mochi'
import type { Lesson } from '../../content/types'
import type { LessonProgress } from '../../db/types'
import { completeLesson, lessonPath, restartLesson } from '../../db/progress'
import { vi } from '../../i18n/vi'
import { addWordsToSrs } from '../../lib/srsActions'
import { useUi } from '../../store/ui'
import { passScore, testScore, XP_PER_CORRECT } from './score'

export function SummaryView({ lesson, progress }: { lesson: Lesson; progress: LessonProgress | undefined }) {
  const navigate = useNavigate()
  const { correct, total } = testScore(lesson, progress)
  const score = total ? correct / total : 0
  const answers = Object.values(progress?.answers ?? {})
  const xp = answers.filter((a) => a.correct).length * XP_PER_CORRECT
  const wrong = answers.filter((a) => !a.correct).length
  const newWords = lesson.steps.filter((s) => s.kind === 'words').reduce((n, s) => n + s.items.length, 0)

  const done = useRef(false)
  useEffect(() => {
    if (!progress || done.current) return
    done.current = true
    void completeLesson(lesson.id, score, passScore(lesson))
    // Từ mới của bài vào hàng ôn tập SRS
    if (lesson.words?.length)
      void addWordsToSrs(lesson.words).then((n) => n > 0 && useUi.getState().toast(vi.review.lessonAdded(n), 'success'))
  }, [progress, lesson, score])

  const mastered = score >= passScore(lesson)
  return (
    <div className="card text-center">
      <Mochi size={110} mood={mastered ? 'cheer' : 'think'} className="animate-float mx-auto" />
      <h2 className="mt-3 text-2xl font-bold">{vi.lesson.summaryTitle}</h2>
      <p className="mt-4 text-lg" data-testid="summary-score">
        {vi.lesson.summaryScore(correct, total)}
      </p>
      <p className={`mt-2 ${mastered ? 'text-brand-700 dark:text-brand-300' : 'text-lilac-700 dark:text-lilac-200'}`}>
        {mastered ? vi.lesson.summaryMastered : vi.lesson.summaryReview(Math.round(passScore(lesson) * 100))}
      </p>
      <div className={`mt-6 grid gap-3 text-sm ${newWords ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {newWords > 0 && (
          <div className="rounded-2xl bg-brand-50 p-3 dark:bg-stone-800">
            <div className="text-2xl font-bold">{newWords}</div>từ mới
          </div>
        )}
        <div className="rounded-2xl bg-brand-50 p-3 dark:bg-stone-800">
          <div className="text-2xl font-bold">{vi.lesson.summaryXp(xp)}</div>điểm XP
        </div>
        <div className="rounded-2xl bg-brand-50 p-3 dark:bg-stone-800">
          <div className="text-2xl font-bold">{wrong}</div>câu sai
        </div>
      </div>
      {wrong > 0 && <p className="mt-3 text-sm text-stone-500">{vi.lesson.summaryWrong(wrong)}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/lo-trinh" className="btn-primary">
          {vi.lesson.backToRoadmap}
        </Link>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            await restartLesson(lesson.id)
            navigate(lessonPath(lesson.id))
          }}
        >
          <RotateCcw size={16} aria-hidden /> Học lại bài
        </button>
      </div>
    </div>
  )
}
