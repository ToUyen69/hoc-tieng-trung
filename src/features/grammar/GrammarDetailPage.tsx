import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, RotateCcw, Star } from 'lucide-react'
import { db } from '../../db/db'
import { updateGrammar, lessonPath } from '../../db/progress'
import { loadGrammar, useLoad } from '../../data/load'
import type { HskLevel } from '../../data/types'
import { getLessonMeta } from '../../content'
import type { ChoiceItem } from '../../content/types'
import type { AnswerRecord } from '../../db/types'
import { playFeedback } from '../../lib/sound'
import { vi } from '../../i18n/vi'
import { GrammarCard } from '../common/GrammarCard'
import { ChoiceView } from '../lesson/ChoiceView'

export function GrammarDetailPage() {
  const { id = '' } = useParams()
  const t = vi.grammarLib
  // mã điểm ngữ pháp dạng g{cấp}-{số}, ví dụ g2-71
  const level = (Number(/^g(\d)-/.exec(id)?.[1]) || 1) as HskLevel
  const data = useLoad(() => loadGrammar(level), [level])
  const progress = useLiveQuery(() => db.grammarProgress.get(id), [id])

  if (data.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (data.status === 'error') return <p className="text-red-600">{t.loadFailed}</p>
  const point = data.data.find((g) => g.id === id)
  if (!point) return <p>{t.notFound}</p>
  const lesson = point.lessonId ? getLessonMeta(point.lessonId) : undefined
  const mastered = !!progress?.mastered

  return (
    <article className="space-y-4">
      <Link to={level === 1 ? '/ngu-phap' : `/ngu-phap?cap=${level}`} className="btn-ghost -ml-2 px-2">
        <ArrowLeft size={18} aria-hidden /> {t.back}
      </Link>
      <GrammarCard point={point} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={mastered ? 'btn-secondary' : 'btn-primary'}
          onClick={() => void updateGrammar(point.id, { mastered: !mastered })}
          data-testid="mark-mastered"
          aria-pressed={mastered}
        >
          <Star size={18} aria-hidden fill={mastered ? 'currentColor' : 'none'} /> {mastered ? t.unmark : t.markMastered}
        </button>
        {lesson && (
          <Link to={lessonPath(lesson.id)} className="btn-ghost">
            {t.inLesson(lesson.title)}
          </Link>
        )}
      </div>
      <Practice key={point.id} items={point.exercises} grammarId={point.id} />
    </article>
  )
}

/** Luyện tập trong thư viện: làm lại thoải mái, chỉ cộng vào thống kê của điểm ngữ pháp */
function Practice({ items, grammarId }: { items: ChoiceItem[]; grammarId: string }) {
  const t = vi.grammarLib
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({})
  const done = Object.keys(answers).length
  const correct = Object.values(answers).filter((a) => a.correct).length
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t.practice}</h2>
        {done > 0 && (
          <span className="flex items-center gap-2 text-sm">
            {t.practiceScore(correct, items.length)}
            <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setAnswers({})}>
              <RotateCcw size={14} aria-hidden /> {t.retry}
            </button>
          </span>
        )}
      </div>
      {items.map((it, i) => (
        <ChoiceView
          key={it.id}
          item={it}
          answer={answers[i]}
          onSpeak={() => undefined}
          contentId={`grammar:${grammarId}:${it.id}`}
          onChoose={(c) => {
            if (answers[i]) return
            const ok = c === it.answer
            void playFeedback(ok)
            setAnswers((a) => ({ ...a, [i]: { choice: c, correct: ok, at: Date.now() } }))
            void updateGrammar(grammarId, { answered: true, correct: ok })
          }}
        />
      ))}
    </section>
  )
}
