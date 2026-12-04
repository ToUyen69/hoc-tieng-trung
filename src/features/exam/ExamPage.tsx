import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Headphones, RotateCcw, Send, XCircle } from 'lucide-react'
import { db, getMeta, setMeta } from '../../db/db'
import { addMistake } from '../../db/progress'
import { loadAllWords, loadChars, loadSentences, loadStories, useLoad } from '../../data/load'
import type { HskLevel } from '../../data/types'
import { playSound } from '../../lib/audio'
import { sessionTracker } from '../../lib/session'
import { vi } from '../../i18n/vi'
import { Modal } from '../common/Modal'
import { PageHeader } from '../common/PageHeader'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { SpeechCheck } from '../practice/SpeechCheck'
import { structureText } from './ExamListPage'
import { buildExam, isCorrect, PASS_RATIO, scoreExam, type Exam, type ExamAnswer, type ExamQ, type ExamScore } from './generate'

const MAX_PLAYS = 2
const DRAFT_KEY = 'examDraft'
const lastKey = (id: string) => `examLast:${id}`

type Phase = 'intro' | 'main' | 'speaking' | 'result'

interface Draft {
  examId: string
  phase: 'main' | 'speaking'
  answers: Record<string, ExamAnswer>
  plays: Record<string, number>
  deadline: number
  current: number
}

/** Tải dữ liệu và tạo đề theo mã hsk{cấp}-de-{số} */
function useExam(id: string) {
  const m = /^hsk([123])-de-(\d+)$/.exec(id)
  const level = Number(m?.[1] ?? 0) as HskLevel
  const no = Number(m?.[2] ?? 0)
  return useLoad(async () => {
    if (!level) return null
    const [sentences, stories, words, chars] = await Promise.all([loadSentences(level), loadStories(level), loadAllWords(), loadChars()])
    return buildExam(level, no, {
      sentences,
      stories,
      words: words.filter((w) => w.level <= level),
      writeChars: new Set(chars.filter((c) => c.writeLevel != null && c.writeLevel <= level).map((c) => c.char)),
    })
  }, [id])
}

export function ExamPage() {
  const { id = '' } = useParams()
  const data = useExam(id)
  const t = vi.exam
  if (data.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (data.status === 'error') return <p className="text-red-600">{t.loadFailed}</p>
  if (!data.data) return <p>{t.notFound}</p>
  return <ExamRunner key={id} exam={data.data} />
}

function ExamRunner({ exam }: { exam: Exam }) {
  const t = vi.exam
  const [phase, setPhase] = useState<Phase>('intro')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saved, setSaved] = useState<Draft | null | undefined>(undefined)
  const [result, setResult] = useState<{ score: ExamScore; answers: Record<string, ExamAnswer>; saved: number } | null>(null)
  const [timeUp, setTimeUp] = useState(false)

  const mainQs = useMemo(() => exam.sections.filter((s) => s.skill !== 'speaking').flatMap((s) => s.questions), [exam])
  const speakQs = useMemo(() => exam.sections.find((s) => s.skill === 'speaking')?.questions ?? [], [exam])

  useEffect(() => {
    void getMeta<Draft>(DRAFT_KEY).then((d) => setSaved(d && d.examId === exam.id ? d : null))
  }, [exam.id])

  // lưu bài làm dở (đóng app mở lại vẫn làm tiếp)
  useEffect(() => {
    if (draft) void setMeta(DRAFT_KEY, draft)
  }, [draft])

  const begin = (d: Draft) => {
    setDraft(d)
    setPhase(d.phase)
  }
  const startNew = () => begin({ examId: exam.id, phase: 'main', answers: {}, plays: {}, deadline: Date.now() + exam.minutes * 60_000, current: 0 })

  const finish = useCallback(
    async (answers: Record<string, ExamAnswer>) => {
      const score = scoreExam(exam, answers)
      await db.mockTests.add({
        level: exam.level,
        testId: exam.id,
        takenAt: Date.now(),
        sectionScores: score.sections,
        wrongItems: score.wrong.map((q) => q.id),
      })
      // chỉ lưu câu đã trả lời sai (câu bỏ trống không làm đầy Sổ tay lỗi)
      const answeredWrong = score.wrong.filter((q) => answers[q.id] != null && answers[q.id] !== '')
      for (const q of answeredWrong) await addMistake(`exam:${exam.id}:${q.id}`, t.mistakeText(exam.level, exam.no, questionLabel(q), rightLabel(q)))
      await setMeta(lastKey(exam.id), answers)
      await db.meta.delete(DRAFT_KEY)
      void sessionTracker.addXp(score.correct)
      setResult({ score, answers, saved: answeredWrong.length })
      setDraft(null)
      setPhase('result')
    },
    [exam, t],
  )

  const submitMain = useCallback(
    (d: Draft, auto = false) => {
      if (auto) setTimeUp(true)
      if (speakQs.length) {
        const next: Draft = { ...d, phase: 'speaking', current: 0, deadline: Date.now() + exam.speakingMinutes * 60_000 }
        setDraft(next)
        setPhase('speaking')
      } else void finish(d.answers)
    },
    [exam, speakQs, finish],
  )

  if (phase === 'result' && result) return <ResultView exam={exam} score={result.score} answers={result.answers} savedMistakes={result.saved} />

  if ((phase === 'main' || phase === 'speaking') && draft) {
    const qs = phase === 'main' ? mainQs : speakQs
    return (
      <>
        {timeUp && phase === 'speaking' && <p className="mb-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{t.timeUp}</p>}
        <Runner
          key={phase}
          exam={exam}
          phase={phase}
          questions={qs}
          draft={draft}
          setDraft={setDraft}
          onSubmit={(d, auto) => (phase === 'main' ? submitMain(d, auto) : void finish(d.answers))}
        />
      </>
    )
  }

  return <Intro exam={exam} saved={saved} onStart={startNew} onResume={() => saved && begin(saved)} />
}

function Intro({ exam, saved, onStart, onResume }: { exam: Exam; saved: Draft | null | undefined; onStart: () => void; onResume: () => void }) {
  const t = vi.exam
  const [last, setLast] = useState<Record<string, ExamAnswer> | null>(null)
  const [showLast, setShowLast] = useState(false)
  useEffect(() => {
    void getMeta<Record<string, ExamAnswer>>(lastKey(exam.id)).then((a) => setLast(a ?? null))
  }, [exam.id])
  if (showLast && last) return <ResultView exam={exam} score={scoreExam(exam, last)} answers={last} savedMistakes={null} />
  return (
    <>
      <Link to="/thi-thu" className="btn-ghost -ml-2 mb-2 px-2">
        <ArrowLeft size={18} aria-hidden /> {t.toList}
      </Link>
      <PageHeader title={`${t.level(exam.level)} · ${t.paper(exam.no)}`}>{structureText(exam.level)}</PageHeader>
      <section className="card space-y-3">
        <span className="inline-block rounded-full bg-lilac-100 px-3 py-1 text-xs font-semibold text-lilac-800 dark:bg-stone-800 dark:text-lilac-200">{t.simulated}</span>
        <ul className="grid gap-2 sm:grid-cols-2">
          {exam.sections.map((s) => (
            <li key={s.skill} className="rounded-2xl bg-brand-50 px-3 py-2 text-sm dark:bg-stone-800">
              <b>{t.skills[s.skill]}</b> · {t.count(s.questions.length)}
            </li>
          ))}
        </ul>
        <ul className="list-disc space-y-1 pl-5 text-sm text-stone-600 dark:text-stone-300">
          {t.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          {saved ? (
            <>
              <button type="button" className="btn-primary" onClick={onResume} data-testid="exam-resume">
                {t.resume}
              </button>
              <button type="button" className="btn-secondary" onClick={onStart}>
                <RotateCcw size={16} aria-hidden /> {t.restart}
              </button>
            </>
          ) : (
            <button type="button" className="btn-primary" onClick={onStart} disabled={saved === undefined} data-testid="exam-start">
              {t.start}
            </button>
          )}
          {last && (
            <button type="button" className="btn-ghost" onClick={() => setShowLast(true)} data-testid="exam-last">
              {t.review}
            </button>
          )}
        </div>
      </section>
    </>
  )
}

function useCountdown(deadline: number, onEnd: () => void) {
  const [now, setNow] = useState(Date.now())
  const ended = useRef(false)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const left = Math.max(0, deadline - now)
  useEffect(() => {
    if (left === 0 && !ended.current) {
      ended.current = true
      onEnd()
    }
  }, [left, onEnd])
  return left
}

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function Runner({
  exam,
  phase,
  questions,
  draft,
  setDraft,
  onSubmit,
}: {
  exam: Exam
  phase: 'main' | 'speaking'
  questions: ExamQ[]
  draft: Draft
  setDraft: (d: Draft) => void
  onSubmit: (d: Draft, auto: boolean) => void
}) {
  const t = vi.exam
  const [confirm, setConfirm] = useState(false)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const left = useCountdown(draft.deadline, useCallback(() => onSubmit(draftRef.current, true), [onSubmit]))
  const idx = Math.min(draft.current, questions.length - 1)
  const q = questions[idx]
  const answered = questions.filter((x) => draft.answers[x.id] != null && draft.answers[x.id] !== '').length
  const go = useCallback((i: number) => setDraft({ ...draftRef.current, current: Math.max(0, Math.min(questions.length - 1, i)) }), [questions.length, setDraft])
  const answer = (a: ExamAnswer) => setDraft({ ...draftRef.current, answers: { ...draftRef.current.answers, [q.id]: a } })
  const played = draft.plays[q.id] ?? 0
  const play = () => {
    if ('audio' in q && q.audio && played < MAX_PLAYS) {
      setDraft({ ...draftRef.current, plays: { ...draftRef.current.plays, [q.id]: played + 1 } })
      void playSound(q.audio)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (anyModalOpen() || confirm || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        go(idx + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(idx - 1)
      } else if (q.kind === 'choice') {
        const n = Number(e.key)
        if (n >= 1 && n <= q.options.length) {
          e.preventDefault()
          answer(n - 1)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // phần đang làm (để hiện nhãn Nghe / Đọc / Viết)
  const section = exam.sections.find((s) => s.questions.includes(q))!

  return (
    <div className="space-y-4" data-testid="exam-runner">
      <div className="card sticky top-2 z-10 flex flex-wrap items-center gap-3 py-3">
        <span className="font-bold">
          {t.level(exam.level)} · {t.paper(exam.no)} {phase === 'speaking' && `· ${t.speakingTitle}`}
        </span>
        <span className="text-sm text-stone-500" data-testid="exam-answered">
          {t.answered(answered, questions.length)}
        </span>
        <span className={`ml-auto flex items-center gap-1 font-mono text-lg font-bold ${left < 5 * 60_000 ? 'text-rose-600' : 'text-brand-700 dark:text-brand-300'}`} title={t.timeLeft} data-testid="exam-timer">
          <Clock size={18} aria-hidden /> {mmss(left)}
        </span>
        <button type="button" className="btn-primary" onClick={() => setConfirm(true)} data-testid="exam-submit">
          <Send size={16} aria-hidden /> {phase === 'speaking' ? t.finish : t.submit}
        </button>
      </div>

      <nav className="flex flex-wrap gap-1" aria-label="Danh sách câu">
        {questions.map((x, i) => {
          const done = draft.answers[x.id] != null && draft.answers[x.id] !== ''
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => go(i)}
              aria-current={i === idx}
              className={`h-8 w-8 rounded-lg text-xs font-semibold ${i === idx ? 'bg-brand-500 text-white' : done ? 'bg-brand-100 text-brand-800 dark:bg-stone-700 dark:text-brand-100' : 'bg-white text-stone-500 ring-1 ring-brand-100 dark:bg-stone-900 dark:ring-stone-700'}`}
              data-testid={`exam-nav-${i + 1}`}
            >
              {i + 1}
            </button>
          )
        })}
      </nav>

      <section className="card space-y-4" data-testid="exam-question" data-part={q.part}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700 dark:bg-stone-800 dark:text-brand-200">{t.skills[section.skill]}</span>
          <span className="font-semibold">{t.question(idx + 1)}</span>
          <span className="text-stone-500">{t.parts[q.part]}</span>
        </div>
        {'audio' in q && q.audio && (q.kind === 'speak' || q.skill === 'listening') && (
          <button type="button" className="btn-secondary" onClick={play} disabled={played >= MAX_PLAYS} data-testid="exam-play">
            <Headphones size={18} aria-hidden /> {t.play(MAX_PLAYS - played)}
          </button>
        )}
        <QuestionBody q={q} value={draft.answers[q.id]} onAnswer={answer} showPinyin={exam.level <= 2} />
      </section>

      <div className="flex items-center justify-between">
        <button type="button" className="btn-ghost" onClick={() => go(idx - 1)} disabled={idx === 0}>
          <ArrowLeft size={18} aria-hidden /> {t.prev}
        </button>
        <button type="button" className="btn-secondary" onClick={() => go(idx + 1)} disabled={idx === questions.length - 1} data-testid="exam-next">
          {t.next} <ArrowRight size={18} aria-hidden />
        </button>
      </div>

      <Modal open={confirm} title={phase === 'speaking' ? t.finish : t.submit} onClose={() => setConfirm(false)}>
        <p className="mb-4">{t.submitConfirm(questions.length - answered)}</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>
            {vi.common.cancel}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setConfirm(false)
              onSubmit(draftRef.current, false)
            }}
            data-testid="exam-confirm"
          >
            {vi.common.confirm}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function QuestionBody({ q, value, onAnswer, showPinyin }: { q: ExamQ; value: ExamAnswer | undefined; onAnswer: (a: ExamAnswer) => void; showPinyin: boolean }) {
  const t = vi.exam
  if (q.kind === 'choice') {
    return (
      <div className="space-y-3">
        {q.passage && <p className="font-han whitespace-pre-line rounded-2xl bg-brand-50/60 p-4 text-2xl leading-relaxed dark:bg-stone-800">{q.passage}</p>}
        {q.prompt && (
          <div className="text-center">
            {showPinyin && q.promptPinyin && <div className="text-sm text-stone-500">{q.promptPinyin}</div>}
            <div className={`font-han ${q.part === 'listen-tf' ? 'text-5xl' : 'text-2xl'}`}>{q.prompt}</div>
          </div>
        )}
        <div className={`grid gap-2 ${q.part === 'listen-tf' ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
          {q.options.map((o, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onAnswer(i)}
              aria-pressed={value === i}
              className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-left transition ${value === i ? 'border-brand-400 bg-brand-50 dark:bg-stone-800' : 'border-brand-100 hover:border-brand-300 dark:border-stone-700'}`}
              data-testid={`exam-opt-${i + 1}`}
            >
              <kbd className="rounded bg-brand-100 px-1.5 text-xs text-brand-700 dark:bg-stone-700 dark:text-brand-200">{i + 1}</kbd>
              <span>
                {showPinyin && q.optionPinyin?.[i] && <span className="block text-xs text-stone-500">{q.optionPinyin[i]}</span>}
                <span className={`font-han ${q.part === 'listen-tf' ? 'text-3xl' : 'text-xl'}`}>{o}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (q.kind === 'order') return <OrderInput key={q.id} pieces={q.pieces} value={typeof value === 'string' ? value : ''} onAnswer={onAnswer} />
  if (q.kind === 'hanzi') {
    return (
      <div className="space-y-3 text-center">
        <p className="font-han text-2xl">{q.prompt}</p>
        <input
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onAnswer(e.target.value)}
          placeholder={t.hanziPlaceholder}
          lang="zh-CN"
          maxLength={2}
          className="font-han w-28 rounded-2xl border-2 border-brand-200 bg-white px-3 py-2 text-center text-3xl outline-none focus:border-brand-400 dark:border-stone-700 dark:bg-stone-900"
          data-testid="exam-hanzi"
        />
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {q.part === 'speak-answer' && <p className="font-han text-center text-2xl">{q.prompt}</p>}
      <SpeechCheck key={q.id} target={q.target} onResult={(ok) => onAnswer(ok)} />
      {value != null && <p className="text-center text-sm font-semibold">{t.spoken(value === true)}</p>}
    </div>
  )
}

function OrderInput({ pieces, value, onAnswer }: { pieces: string[]; value: string; onAnswer: (a: ExamAnswer) => void }) {
  const t = vi.exam
  // khôi phục thứ tự đã chọn từ câu đã ghép
  const [chosen, setChosen] = useState<number[]>(() => {
    const out: number[] = []
    let rest = value
    while (rest) {
      const i = pieces.findIndex((p, k) => !out.includes(k) && rest.startsWith(p))
      if (i < 0) break
      out.push(i)
      rest = rest.slice(pieces[i].length)
    }
    return out
  })
  const update = (next: number[]) => {
    setChosen(next)
    onAnswer(next.length ? next.map((k) => pieces[k]).join('') : null)
  }
  return (
    <div className="space-y-3">
      <div className="font-han flex min-h-14 flex-wrap items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-brand-200 p-2 text-2xl dark:border-stone-700" data-testid="exam-order-built">
        {chosen.map((k) => pieces[k]).join('') || <span className="text-sm text-stone-400">…</span>}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {pieces.map((p, i) => (
          <button
            key={i}
            type="button"
            disabled={chosen.includes(i)}
            onClick={() => update([...chosen, i])}
            className="font-han rounded-xl border-2 border-brand-200 bg-white px-3 py-2 text-xl transition hover:border-brand-400 disabled:opacity-30 dark:border-stone-700 dark:bg-stone-900"
            data-testid={`exam-piece-${i}`}
          >
            {p}
          </button>
        ))}
      </div>
      {chosen.length > 0 && (
        <div className="text-center">
          <button type="button" className="btn-ghost text-sm" onClick={() => update([])}>
            <RotateCcw size={14} aria-hidden /> {t.orderReset}
          </button>
        </div>
      )}
    </div>
  )
}

function questionLabel(q: ExamQ): string {
  if (q.kind === 'choice') return q.part === 'listen-pick' ? 'Nghe chọn câu' : q.part === 'listen-tf' ? `Nghe: có từ ${q.prompt}?` : q.prompt
  if (q.kind === 'order') return q.pieces.join(' / ')
  return q.prompt
}

function rightLabel(q: ExamQ): string {
  if (q.kind === 'choice') return q.part === 'listen-tf' ? (q.answer === 0 ? '√ có' : '× không') : q.options[q.answer]
  if (q.kind === 'speak') return q.target
  return q.answer
}

function yourLabel(q: ExamQ, a: ExamAnswer | undefined): string {
  const t = vi.exam
  if (a == null || a === '') return t.noAnswer
  if (q.kind === 'choice') return typeof a === 'number' ? q.options[a] : t.noAnswer
  if (q.kind === 'speak') return t.spoken(a === true)
  return String(a)
}

function ResultView({ exam, score, answers, savedMistakes }: { exam: Exam; score: ExamScore; answers: Record<string, ExamAnswer>; savedMistakes: number | null }) {
  const t = vi.exam
  const [onlyWrong, setOnlyWrong] = useState(true)
  const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0
  const pass = score.total > 0 && score.correct / score.total >= PASS_RATIO
  const numbered = exam.sections.flatMap((s) => s.questions.map((q) => ({ q, skill: s.skill }))).map((x, i) => ({ ...x, n: i + 1 }))
  return (
    <div className="space-y-4" data-testid="exam-result">
      <PageHeader title={`${t.result} · ${t.level(exam.level)} · ${t.paper(exam.no)}`} />
      <section className="card space-y-3">
        <div className="text-3xl font-bold" data-testid="exam-total">
          {t.total(pct)}
        </div>
        <p className={pass ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-stone-600 dark:text-stone-300'}>{pass ? t.passed : t.failed}</p>
        <p className="text-sm text-stone-500">
          {t.goal} {t.passNote}
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(score.sections).map(([k, v]) => {
            const p = v && v.total ? Math.round((v.correct / v.total) * 100) : 0
            return (
              <div key={k} className="rounded-2xl bg-brand-50 p-3 dark:bg-stone-800" data-testid={`exam-score-${k}`}>
                <div className="text-sm text-stone-500">{t.skills[k]}</div>
                <div className="text-xl font-bold">
                  {v?.correct}/{v?.total} · {p}%
                </div>
                <div className="mt-1 h-2 rounded-full bg-white dark:bg-stone-700">
                  <div className="h-2 rounded-full bg-gradient-to-r from-brand-400 to-lilac-500" style={{ width: `${p}%` }} />
                </div>
              </div>
            )
          })}
        </div>
        {savedMistakes != null && savedMistakes > 0 && <p className="text-sm">{t.mistakesSaved(savedMistakes)}</p>}
        <div className="flex flex-wrap gap-2">
          <Link to="/thi-thu" className="btn-secondary">
            {t.toList}
          </Link>
          <button type="button" className="btn-ghost" onClick={() => window.location.reload()}>
            <RotateCcw size={16} aria-hidden /> {t.again}
          </button>
        </div>
      </section>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="font-bold">{t.review}</h2>
          <div className="ml-auto flex gap-1">
            {[true, false].map((w) => (
              <button
                key={String(w)}
                type="button"
                aria-pressed={onlyWrong === w}
                onClick={() => setOnlyWrong(w)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${onlyWrong === w ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-800 dark:bg-stone-800 dark:text-brand-100'}`}
              >
                {w ? t.onlyWrong : t.all}
              </button>
            ))}
          </div>
        </div>
        <ol className="space-y-3">
          {numbered.map(({ q, skill, n }) => {
              const ok = isCorrect(q, answers[q.id])
              if (onlyWrong && ok) return null
              return (
                <li key={q.id} className="rounded-2xl border-2 border-brand-50 p-3 text-sm dark:border-stone-800" data-testid={`exam-review-${q.id}`}>
                  <div className="flex items-start gap-2">
                    {ok ? <CheckCircle2 size={18} className="shrink-0 text-emerald-500" aria-label="Đúng" /> : <XCircle size={18} className="shrink-0 text-rose-500" aria-label="Sai" />}
                    <div className="min-w-0 space-y-1">
                      <div className="font-semibold">
                        {t.question(n)} · {t.skills[skill]}
                        <span className="font-han ml-2 font-normal">{questionLabel(q)}</span>
                      </div>
                      <div>
                        {t.yourAnswer}: <span className="font-han">{yourLabel(q, answers[q.id])}</span> · {t.rightAnswer}: <span className="font-han font-semibold text-emerald-700 dark:text-emerald-300">{rightLabel(q)}</span>
                      </div>
                      <div className="text-stone-600 dark:text-stone-400">{q.explain}</div>
                    </div>
                  </div>
                </li>
              )
            })}
        </ol>
      </section>
    </div>
  )
}
