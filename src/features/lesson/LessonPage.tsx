import { useCallback, useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowRight, Save, X } from 'lucide-react'
import { getLesson } from '../../content'
import type { ChoiceItem, Lesson } from '../../content/types'
import { db } from '../../db/db'
import { addMistake, answerKey, lessonPath, recordAnswer, savePosition } from '../../db/progress'
import { vi } from '../../i18n/vi'
import { sessionTracker } from '../../lib/session'
import { requestPersistOnce } from '../../lib/persist'
import { playFeedback } from '../../lib/sound'
import { speak } from '../../lib/tts'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { InfoView } from './InfoView'
import { ChoiceView } from './ChoiceView'
import { SummaryView } from './SummaryView'
import { XP_PER_CORRECT } from './score'


export function LessonPage() {
  const { lessonId = '', step, item } = useParams()
  const lesson = getLesson(lessonId)
  if (!lesson) return <p className="p-8">{vi.lesson.notFound}</p>

  const s = clamp(Number(step) - 1 || 0, 0, lesson.steps.length - 1)
  const i = clamp(Number(item) - 1 || 0, 0, Math.max(0, lesson.steps[s].items.length - 1))
  if (String(s + 1) !== step || String(i + 1) !== item) return <Navigate to={lessonPath(lesson.id, s, i)} replace />
  return <LessonRunner lesson={lesson} stepIndex={s} itemIndex={i} />
}

function LessonRunner({ lesson, stepIndex, itemIndex }: { lesson: Lesson; stepIndex: number; itemIndex: number }) {
  const navigate = useNavigate()
  const step = lesson.steps[stepIndex]
  const current = step.items[itemIndex]
  const progress = useLiveQuery(() => db.lessonProgress.get(lesson.id), [lesson.id])
  const answer = progress?.answers[answerKey(stepIndex, itemIndex)]

  // Lưu vị trí mỗi lần chuyển câu / chuyển bước
  useEffect(() => {
    void savePosition({
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      stepIndex,
      stepCount: lesson.steps.length,
      stepTitle: step.title,
      itemIndex,
      itemCount: step.items.length,
    })
  }, [lesson, stepIndex, itemIndex, step])

  const isLastItem = itemIndex >= step.items.length - 1
  const isLastStep = stepIndex >= lesson.steps.length - 1
  const atEnd = isLastStep && isLastItem
  const canGoNext = !atEnd && (current?.kind !== 'choice' || !!answer)

  const goNext = useCallback(() => {
    if (!canGoNext) return
    if (!isLastItem) navigate(lessonPath(lesson.id, stepIndex, itemIndex + 1))
    else navigate(lessonPath(lesson.id, stepIndex + 1, 0))
  }, [canGoNext, isLastItem, navigate, lesson.id, stepIndex, itemIndex])

  const goPrev = useCallback(() => {
    if (itemIndex > 0) navigate(lessonPath(lesson.id, stepIndex, itemIndex - 1))
    else if (stepIndex > 0) {
      const prev = lesson.steps[stepIndex - 1]
      navigate(lessonPath(lesson.id, stepIndex - 1, Math.max(0, prev.items.length - 1)))
    }
  }, [itemIndex, stepIndex, navigate, lesson])

  const choose = useCallback(
    async (choice: number) => {
      if (!current || current.kind !== 'choice' || answer) return
      const correct = choice === current.answer
      void requestPersistOnce() // lần lưu quan trọng đầu tiên, trong thao tác của người dùng
      void playFeedback(correct)
      await recordAnswer(lesson.id, stepIndex, itemIndex, { choice, correct }, current.skill)
      if (correct) await sessionTracker.addXp(XP_PER_CORRECT)
      else await addMistake(`${lesson.id}:${current.id}`, current.prompt + (current.zh ? ` — ${current.zh}` : ''))
    },
    [current, answer, lesson.id, stepIndex, itemIndex],
  )

  const speakCurrent = useCallback(() => {
    if (!current) return
    const text = current.kind === 'choice' ? (current.audio ?? current.zh) : current.zh
    if (text) void speak(text.replace(/^[A-Z]：/, ''))
  }, [current])

  // Phím tắt trong bài
  const handlers = useRef({ goNext, choose, speakCurrent })
  handlers.current = { goNext, choose, speakCurrent }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (anyModalOpen() || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') navigate('/lo-trinh')
      else if (e.key === 'Enter') {
        e.preventDefault()
        handlers.current.goNext()
      } else if (e.key === ' ') {
        e.preventDefault()
        handlers.current.speakCurrent()
      } else if (/^[1-4]$/.test(e.key)) handlers.current.choose(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-4 sm:px-6">
      <header className="flex items-center gap-3">
        <Link to="/lo-trinh" className="btn-ghost px-2" aria-label={vi.lesson.exit} title={`${vi.lesson.exit} (Esc)`}>
          <X size={20} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{lesson.title}</div>
          <StepBar lesson={lesson} stepIndex={stepIndex} />
        </div>
        <span className="hidden items-center gap-1 text-xs text-stone-400 sm:flex" title={vi.lesson.savedAuto}>
          <Save size={14} aria-hidden /> {vi.lesson.savedAuto}
        </span>
      </header>

      <div className="mt-6 flex items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold" data-testid="step-title">
          {vi.lesson.stepOf(stepIndex + 1, lesson.steps.length)} — {step.title}
        </h1>
        {step.items.length > 0 && (
          <span className="text-sm text-stone-500" data-testid="item-counter">
            {vi.lesson.itemOf(itemIndex + 1, step.items.length)}
          </span>
        )}
      </div>

      <section className="mt-4 flex-1">
        {step.kind === 'summary' ? (
          <SummaryView lesson={lesson} progress={progress} />
        ) : current?.kind === 'info' ? (
          <InfoView item={current} onSpeak={speakCurrent} contentId={`${lesson.id}:${stepIndex}:${itemIndex}`} />
        ) : current?.kind === 'choice' ? (
          <ChoiceView item={current as ChoiceItem} answer={answer} onChoose={choose} onSpeak={speakCurrent} contentId={`${lesson.id}:${current.id}`} />
        ) : null}
      </section>

      <footer className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t-2 border-brand-100 bg-[var(--color-paper)] py-4 dark:border-stone-800 dark:bg-[#1e141b]">
        <button type="button" className="btn-secondary" onClick={goPrev} disabled={stepIndex === 0 && itemIndex === 0}>
          <ArrowLeft size={18} aria-hidden /> {vi.common.prev}
        </button>
        <span className="hidden text-xs text-stone-400 md:block">{vi.lesson.keysHint}</span>
        {!(isLastStep && isLastItem) && (
          <button type="button" className="btn-primary" onClick={goNext} disabled={!canGoNext} data-testid="next-button">
            {isLastItem ? vi.lesson.nextStep : vi.lesson.nextItem} <ArrowRight size={18} aria-hidden />
          </button>
        )}
      </footer>
    </div>
  )
}

function StepBar({ lesson, stepIndex }: { lesson: Lesson; stepIndex: number }) {
  return (
    <div className="mt-1.5 flex gap-1.5" aria-hidden>
      {lesson.steps.map((st, idx) => (
        <div
          key={idx}
          title={st.title}
          className={`h-2 flex-1 rounded-full ${idx < stepIndex ? 'bg-brand-400' : idx === stepIndex ? 'bg-gradient-to-r from-brand-400 to-lilac-400' : 'bg-brand-100 dark:bg-stone-700'}`}
        />
      ))}
    </div>
  )
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}
