import { useCallback, useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowRight, RefreshCw, Save, X } from 'lucide-react'
import { loadLesson } from '../../content'
import { useLoad } from '../../data/load'
import { isGraded, type Lesson, type LessonItem } from '../../content/types'
import { db } from '../../db/db'
import { useSrsCounts } from '../../lib/srsActions'
import { addMistake, answerKey, lessonPath, recordAnswer, savePosition, updateGrammar } from '../../db/progress'
import { vi } from '../../i18n/vi'
import { sessionTracker } from '../../lib/session'
import { requestPersistOnce } from '../../lib/persist'
import { playFeedback } from '../../lib/sound'
import { playSound } from '../../lib/audio'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { InfoView } from './InfoView'
import { ChoiceView } from './ChoiceView'
import { InputView, checkInput } from './InputView'
import { StrokeView } from './StrokeView'
import { SpeakView } from './SpeakView'
import { SummaryView } from './SummaryView'
import { WordView } from './WordView'
import { DialogueView } from './DialogueView'
import { GrammarCard } from '../common/GrammarCard'
import { Sparkles } from 'lucide-react'
import { XP_PER_CORRECT } from './score'

export function LessonPage() {
  const { lessonId = '', step, item } = useParams()
  const loaded = useLoad(() => loadLesson(lessonId), [lessonId])
  if (loaded.status === 'loading') return <p className="p-8 text-stone-500">{vi.lesson.loading}</p>
  const lesson = loaded.status === 'ok' ? loaded.data : undefined
  if (!lesson) return <p className="p-8">{vi.lesson.notFound}</p>

  const s = clamp(Number(step) - 1 || 0, 0, lesson.steps.length - 1)
  const i = clamp(Number(item) - 1 || 0, 0, Math.max(0, lesson.steps[s].items.length - 1))
  if (String(s + 1) !== step || String(i + 1) !== item) return <Navigate to={lessonPath(lesson.id, s, i)} replace />
  return <LessonRunner lesson={lesson} stepIndex={s} itemIndex={i} />
}

/** Âm thanh phát khi bấm Space */
function soundOf(it: LessonItem | undefined): string | undefined {
  if (!it) return undefined
  if (it.kind === 'stroke') return it.char
  if (it.kind === 'speak') return it.audio
  if (it.kind === 'word') return it.word.hanzi
  if (it.kind === 'grammar' || it.kind === 'dialogue') return undefined
  return it.audio ?? it.zh
}

function LessonRunner({ lesson, stepIndex, itemIndex }: { lesson: Lesson; stepIndex: number; itemIndex: number }) {
  const navigate = useNavigate()
  const step = lesson.steps[stepIndex]
  const current = step.items[itemIndex]
  const progress = useLiveQuery(() => db.lessonProgress.get(lesson.id), [lesson.id])
  const answer = progress?.answers[answerKey(stepIndex, itemIndex)]
  const itemKey = `${stepIndex}:${itemIndex}`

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
  const canGoNext = !atEnd && (!isGraded(current) || !!answer)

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

  /** Chấm một câu: số thứ tự đáp án (câu chọn) hoặc chuỗi gõ vào (câu gõ) */
  const grade = useCallback(
    async (choice: number | string) => {
      if (!isGraded(current) || answer) return
      let correct: boolean
      if (current.kind === 'choice') {
        if (typeof choice !== 'number' || choice >= current.options.length) return
        correct = choice === current.answer
      } else correct = checkInput(current, String(choice))
      void requestPersistOnce() // lần lưu quan trọng đầu tiên, trong thao tác của người dùng
      void playFeedback(correct)
      await recordAnswer(lesson.id, stepIndex, itemIndex, { choice, correct }, current.skill)
      const g = current.id.match(/^(g\d-\d{2})-q/)
      if (g) await updateGrammar(g[1], { answered: true, correct })
      if (correct) await sessionTracker.addXp(XP_PER_CORRECT)
      else {
        const right = current.kind === 'choice' ? current.options[current.answer] : current.answers[0]
        const mine = current.kind === 'choice' ? current.options[choice as number] : String(choice)
        await addMistake(
          `${lesson.id}:${current.id}`,
          [current.prompt + (current.zh ? ` — ${current.zh}` : ''), vi.notebook.mistakeLine(right, mine), lesson.title].join(String.fromCharCode(10)),
        )
      }
    },
    [current, answer, lesson.id, stepIndex, itemIndex],
  )

  const speakCurrent = useCallback(() => {
    const sound = soundOf(current)
    if (sound) void playSound(sound.replace(/^[A-Z]：/, ''))
  }, [current])

  // Phím tắt trong bài
  const handlers = useRef({ goNext, grade, speakCurrent, current })
  handlers.current = { goNext, grade, speakCurrent, current }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (anyModalOpen() || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const h = handlers.current
      if (e.key === 'Escape') navigate('/lo-trinh')
      else if (e.key === 'Enter') {
        e.preventDefault()
        h.goNext()
      } else if (e.key === ' ') {
        e.preventDefault()
        h.speakCurrent()
      } else if (/^[1-4]$/.test(e.key) && h.current?.kind === 'choice') void h.grade(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const contentId =
    current?.kind === 'word'
      ? `word:${current.word.id}`
      : current?.kind === 'grammar'
        ? `grammar:${current.point.id}`
        : current && 'id' in current
          ? `${lesson.id}:${current.id}`
          : `${lesson.id}:${itemKey}`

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
        {lesson.aiWritten && (
          <span className="hidden items-center gap-1 rounded-full bg-lilac-100 px-2 py-0.5 text-xs font-semibold text-lilac-700 sm:flex dark:bg-stone-800 dark:text-lilac-200" title={vi.lesson.aiBadgeTitle} data-testid="ai-badge">
            <Sparkles size={12} aria-hidden /> {vi.lesson.aiBadge}
          </span>
        )}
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

      {step.kind === 'review' && itemIndex === 0 && <DueBanner back={lessonPath(lesson.id, stepIndex, 0)} />}

      <section className="mt-4 flex-1">
        {step.kind === 'summary' ? (
          <SummaryView lesson={lesson} progress={progress} />
        ) : current?.kind === 'info' ? (
          <InfoView key={itemKey} item={current} onSpeak={speakCurrent} contentId={contentId} />
        ) : current?.kind === 'choice' ? (
          <ChoiceView item={current} answer={answer} onChoose={(i) => void grade(i)} onSpeak={speakCurrent} contentId={contentId} />
        ) : current?.kind === 'input' ? (
          <InputView item={current} answer={answer} onSubmit={(v) => void grade(v)} onSpeak={speakCurrent} contentId={contentId} />
        ) : current?.kind === 'stroke' ? (
          <StrokeView key={itemKey} item={current} contentId={contentId} />
        ) : current?.kind === 'speak' ? (
          <SpeakView key={itemKey} item={current} contentId={contentId} />
        ) : current?.kind === 'word' ? (
          <WordView key={itemKey} item={current} contentId={contentId} />
        ) : current?.kind === 'grammar' ? (
          <GrammarStepView key={itemKey} point={current.point} />
        ) : current?.kind === 'dialogue' ? (
          <DialogueView key={itemKey} item={current} contentId={contentId} />
        ) : null}
      </section>

      <footer className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t-2 border-brand-100 bg-[var(--color-paper)] py-4 dark:border-stone-800 dark:bg-[#1e141b]">
        <button type="button" className="btn-secondary" onClick={goPrev} disabled={stepIndex === 0 && itemIndex === 0}>
          <ArrowLeft size={18} aria-hidden /> {vi.common.prev}
        </button>
        <span className="hidden text-xs text-stone-400 md:block">{vi.lesson.keysHint}</span>
        {!atEnd && (
          <button type="button" className="btn-primary" onClick={goNext} disabled={!canGoNext} data-testid="next-button">
            {isLastItem ? vi.lesson.nextStep : vi.lesson.nextItem} <ArrowRight size={18} aria-hidden />
          </button>
        )}
      </footer>
    </div>
  )
}

function GrammarStepView({ point }: { point: import('../../content/types').GrammarPoint }) {
  useEffect(() => {
    void updateGrammar(point.id, { learned: true })
  }, [point.id])
  return <GrammarCard point={point} showLibraryLink />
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

/** Bước Ôn nhanh: nếu có thẻ SRS đến hạn thì mời ôn khoảng 5 phút (tối đa 15 thẻ) rồi quay lại bài */
function DueBanner({ back }: { back: string }) {
  const srs = useSrsCounts()
  if (!srs || srs.due === 0) return null
  return (
    <div className="card mt-4 flex flex-wrap items-center gap-3 border-brand-200 bg-brand-50/70 dark:bg-stone-800" data-testid="due-banner">
      <RefreshCw size={20} className="text-brand-500" aria-hidden />
      <p className="flex-1 text-sm">{vi.review.lessonBanner(srs.due)}</p>
      <Link to={`/on-tap?max=15&ve=${encodeURIComponent(back)}`} className="btn-primary px-4 py-2 text-sm">
        {vi.review.startShort(Math.min(15, srs.due))}
      </Link>
    </div>
  )
}
