import { useEffect, useRef, useState } from 'react'
import { Mic, Play, Sparkles, Volume2 } from 'lucide-react'
import speakingData from '../../../content/speaking.json'
import { recordSkill } from '../../../db/progress'
import { loadSentences } from '../../../data/load'
import type { HskLevel } from '../../../data/types'
import { recordClip } from '../../../lib/recorder'
import { shuffle } from '../../../lib/random'
import { playSound } from '../../../lib/audio'
import { vi } from '../../../i18n/vi'
import { LevelChips, useLevel } from '../ui'
import { wordsOf } from '../writing/SentenceDrills'

interface Line {
  zh: string
  pinyin: string
  vi: string
}
interface Prompt extends Line {
  part: 0 | 1 | 2
  sample?: Line
  prep: number
  answer: number
}
type LevelData = { timing: { prep: number; answer: number; topicPrep: number; topicAnswer: number }; questions: (Line & { sample: Line })[]; topics: (Line & { sample: Line })[] }
const DATA = speakingData.levels as Record<'1' | '2' | '3', LevelData>

async function buildExam(level: HskLevel): Promise<Prompt[]> {
  const d = DATA[String(level) as '1' | '2' | '3']
  // Phần 1 lấy câu trong ngân hàng của cấp (cấp chưa có câu thì dùng HSK 1)
  let bank = await loadSentences(level)
  if (!bank.length) bank = await loadSentences(1)
  const repeat = shuffle(bank.filter((s) => wordsOf(s).length >= 3 && wordsOf(s).length <= 8)).slice(0, 3)
  return [
    ...repeat.map((s) => ({ zh: s.zh, pinyin: s.pinyin, vi: s.vi, part: 0 as const, prep: 0, answer: Math.ceil(3 + [...s.zh].length * 0.5) })),
    ...shuffle(d.questions)
      .slice(0, 3)
      .map((q) => ({ ...q, part: 1 as const, prep: d.timing.prep, answer: d.timing.answer })),
    ...shuffle(d.topics)
      .slice(0, 1)
      .map((q) => ({ ...q, part: 2 as const, prep: d.timing.topicPrep, answer: d.timing.topicAnswer })),
  ]
}

type Phase = 'listen' | 'prep' | 'answer'

/** Thi Nói mô phỏng: đếm giờ chuẩn bị, tự ghi âm trong thời gian trả lời, cuối bài nghe lại và tự chấm */
export function SpeakingExam() {
  const t = vi.speaking.exam
  const [level, setLevel] = useLevel()
  const [exam, setExam] = useState<Prompt[] | null>(null)
  const [i, setI] = useState(0)
  const [clips, setClips] = useState<(string | null)[]>([])
  const [finished, setFinished] = useState(false)

  // giải phóng bản ghi khi rời trang
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const start = async () => {
    setExam(await buildExam(level))
    setI(0)
    setClips([])
    setFinished(false)
  }

  if (!exam)
    return (
      <section className="card space-y-4" data-testid="exam-intro">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">{t.label}</span>
          <LevelChips value={level} onChange={setLevel} />
        </div>
        <p className="text-sm text-stone-600 dark:text-stone-300">{t.note}</p>
        <ol className="space-y-2">
          {t.parts.map((p, k) => (
            <li key={p} className="rounded-2xl bg-brand-50/60 p-3 dark:bg-stone-800">
              <div className="font-semibold">{p}</div>
              <div className="text-sm text-stone-600 dark:text-stone-300">{t.partDesc[k]}</div>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-primary" onClick={() => void start()} data-testid="exam-start">
          <Mic size={18} aria-hidden /> {t.start}
        </button>
      </section>
    )

  if (finished)
    return (
      <section className="space-y-3" data-testid="exam-review">
        <p className="card font-semibold">{t.finished}</p>
        {exam.map((p, k) => (
          <ReviewItem key={k} p={p} url={clips[k] ?? null} index={k} total={exam.length} />
        ))}
        <button type="button" className="btn-secondary" onClick={() => setExam(null)}>
          {vi.review.again}
        </button>
      </section>
    )

  return (
    <ExamQuestion
      key={i}
      p={exam[i]}
      index={i}
      total={exam.length}
      onDone={(blob) => {
        const url = blob ? URL.createObjectURL(blob) : null
        if (url) urls.current.push(url)
        setClips((c) => [...c, url])
        if (i + 1 < exam.length) setI(i + 1)
        else setFinished(true)
      }}
    />
  )
}

function useCountdown(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds)
  const end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => {
    if (!running) return
    setLeft(seconds)
    const t0 = Date.now()
    const id = setInterval(() => {
      const l = Math.max(0, seconds - Math.floor((Date.now() - t0) / 1000))
      setLeft(l)
      if (l === 0) {
        clearInterval(id)
        end.current()
      }
    }, 250)
    return () => clearInterval(id)
  }, [seconds, running])
  return left
}

function ExamQuestion({ p, index, total, onDone }: { p: Prompt; index: number; total: number; onDone: (blob: Blob | null) => void }) {
  const t = vi.speaking.exam
  const [phase, setPhase] = useState<Phase>(p.part === 2 ? 'prep' : 'listen')
  const [noMic, setNoMic] = useState(false)
  const stopRef = useRef<() => void>(() => {})
  const doneRef = useRef(false)
  // Bấm "Xong rồi" trước khi micro kịp mở: nhớ lại để dừng ngay khi sẵn sàng
  const wantStop = useRef(false)
  const noMicRef = useRef(false)

  // Phần 1, 2: phát câu (hoặc câu hỏi) rồi sang chuẩn bị / trả lời
  useEffect(() => {
    if (phase !== 'listen') return
    let alive = true
    void playSound(p.zh).then(() => alive && setPhase(p.prep > 0 ? 'prep' : 'answer'))
    return () => {
      alive = false
    }
  }, [phase, p])

  // Bắt đầu ghi âm khi vào lượt trả lời
  useEffect(() => {
    if (phase !== 'answer') return
    let alive = true
    void recordClip(p.answer + 1).then((r) => {
      if (!alive) return
      if ('error' in r) {
        noMicRef.current = true
        setNoMic(true)
        if (wantStop.current) finish(null)
        return
      }
      stopRef.current = r.stop
      void r.done.then((blob) => finish(blob))
      if (wantStop.current) r.stop()
    })
    return () => {
      alive = false
      stopRef.current()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  function finish(blob: Blob | null) {
    if (doneRef.current) return
    doneRef.current = true
    onDone(blob)
  }

  const prepLeft = useCountdown(p.prep, phase === 'prep', () => setPhase('answer'))
  const stopNow = () => {
    wantStop.current = true
    if (noMicRef.current) finish(null)
    else stopRef.current()
  }
  const answerLeft = useCountdown(p.answer, phase === 'answer', stopNow)

  return (
    <section className="card space-y-4 text-center" data-testid="exam-question" data-part={p.part}>
      <div className="flex items-center justify-between text-xs text-stone-500">
        <span className="font-semibold text-brand-600">{t.parts[p.part]}</span>
        <span>{t.question(index + 1, total)}</span>
      </div>
      {p.part === 2 ? (
        <div>
          <p className="font-han text-3xl">{p.zh}</p>
          <p className="text-sm text-stone-500">
            {p.pinyin} · {p.vi}
          </p>
        </div>
      ) : (
        <p className="text-sm text-stone-500">{t.partDesc[p.part]}</p>
      )}
      {phase === 'listen' && (
        <p className="flex items-center justify-center gap-2 text-brand-700 dark:text-brand-300">
          <Volume2 size={20} className="animate-pulse" aria-hidden /> …
        </p>
      )}
      {phase === 'prep' && (
        <>
          <p className="text-2xl font-bold" data-testid="exam-prep">
            {t.prepare(prepLeft)}
          </p>
          <button type="button" className="btn-secondary" onClick={() => setPhase('answer')} data-testid="exam-skip-prep">
            {t.skipPrep}
          </button>
        </>
      )}
      {phase === 'answer' && (
        <>
          <p className="flex items-center justify-center gap-2 text-2xl font-bold text-brand-700 dark:text-brand-300" data-testid="exam-answer">
            <Mic size={22} className="animate-pulse" aria-hidden /> {t.answer(answerLeft)}
          </p>
          {noMic && <p className="mx-auto max-w-md rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{t.noMic}</p>}
          <button
            type="button"
            className="btn-primary"
            data-testid="exam-finish-now"
            onClick={stopNow}
          >
            {t.finishNow}
          </button>
        </>
      )}
    </section>
  )
}

function ReviewItem({ p, url, index, total }: { p: Prompt; url: string | null; index: number; total: number }) {
  const t = vi.speaking.exam
  const [rated, setRated] = useState<boolean | null>(null)
  const ref = p.part === 0 ? p : p.sample
  return (
    <div className="card space-y-2">
      <div className="flex items-center justify-between text-xs text-stone-500">
        <span className="font-semibold text-brand-600">{t.parts[p.part]}</span>
        <span>{t.question(index + 1, total)}</span>
      </div>
      <div className="flex items-start gap-2">
        <button type="button" className="btn-ghost shrink-0 p-2" onClick={() => void playSound(p.zh)} aria-label={vi.common.listen}>
          <Volume2 size={16} />
        </button>
        <div>
          <p className="font-han text-xl">{p.zh}</p>
          <p className="text-xs text-stone-500">
            {p.pinyin} · {p.vi}
          </p>
        </div>
      </div>
      {url && (
        <button type="button" className="btn-secondary text-sm" onClick={() => void new Audio(url).play()}>
          <Play size={14} aria-hidden /> {t.playMine}
        </button>
      )}
      {ref && p.part !== 0 && (
        <div className="rounded-2xl bg-lilac-100/50 p-3 text-sm dark:bg-stone-800">
          <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-lilac-700 dark:text-lilac-200">
            <Sparkles size={12} aria-hidden /> {t.sampleAnswer}
            <button type="button" className="btn-ghost p-1" onClick={() => void playSound(ref.zh)} aria-label={vi.common.listen}>
              <Volume2 size={14} />
            </button>
          </div>
          <p className="font-han text-lg">{ref.zh}</p>
          <p className="text-xs text-stone-500">{ref.pinyin}</p>
          <p className="text-xs">{ref.vi}</p>
        </div>
      )}
      {p.part === 2 && (
        <ul className="list-disc pl-5 text-xs text-stone-500">
          {t.selfCheck.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        {[true, false].map((ok) => (
          <button
            key={String(ok)}
            type="button"
            className={`btn px-3 py-1 text-xs ${rated === ok ? 'btn-primary' : 'btn-secondary'}`}
            disabled={rated != null}
            onClick={() => {
              setRated(ok)
              void recordSkill('speaking', ok, `exam:${p.zh}`)
            }}
          >
            {ok ? vi.speaking.selfGood : vi.speaking.selfBad}
          </button>
        ))}
      </div>
    </div>
  )
}
