import { useEffect, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'
import { PenLine, Play } from 'lucide-react'
import { vi } from '../../i18n/vi'

/** Đường dẫn file nét chữ do build-data chép vào public/data/strokes/<mã hex>.json */
export const strokeUrl = (ch: string) => `${import.meta.env.BASE_URL}data/strokes/${ch.codePointAt(0)!.toString(16)}.json`

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loader = (ch: string, onLoad: (d: any) => void, onError: (e?: unknown) => void) => {
  fetch(strokeUrl(ch))
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then(onLoad, onError)
}

export type QuizLevel = 'trace' | 'blind'

/**
 * Ô 田字格 có hoạt ảnh thứ tự nét; tùy chọn viết thử.
 * - quiz="trace": viết theo nét mờ; quiz="blind": viết không gợi ý (gợi ý sau 3 lần sai).
 * - autoQuiz: vào thẳng chế độ viết thay vì chạy hoạt ảnh.
 */
export function StrokeBox({
  char,
  size = 220,
  practice = false,
  quiz: level = 'trace',
  autoQuiz = false,
  hideButtons = false,
  onComplete,
}: {
  char: string
  size?: number
  practice?: boolean
  quiz?: QuizLevel
  autoQuiz?: boolean
  hideButtons?: boolean
  onComplete?: (mistakes: number) => void
}) {
  const doneCb = useRef(onComplete)
  doneCb.current = onComplete
  const host = useRef<HTMLDivElement>(null)
  const writer = useRef<HanziWriter | null>(null)
  const [mode, setMode] = useState<'watch' | 'quiz' | 'done'>('watch')
  const [mistakes, setMistakes] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    el.innerHTML = ''
    setFailed(false)
    setMode('watch')
    const dark = document.documentElement.classList.contains('dark')
    const w = HanziWriter.create(el, char, {
      width: size,
      height: size,
      padding: 12,
      showOutline: !(autoQuiz && level === 'blind'),
      strokeColor: dark ? '#fbcfe3' : '#3a2333',
      radicalColor: dark ? '#f9a8d4' : '#db2f78',
      outlineColor: dark ? '#4e3a47' : '#f0dfe8',
      highlightColor: '#c4a7f5',
      drawingColor: '#ee4f92',
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 350,
      charDataLoader: loader,
      onLoadCharDataError: () => setFailed(true),
    })
    writer.current = w
    if (autoQuiz) startQuiz(w, level)
    else void w.animateCharacter()
    return () => {
      w.cancelQuiz()
      writer.current = null
      el.innerHTML = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, size, autoQuiz, level])

  function startQuiz(w: HanziWriter, lv: QuizLevel) {
    setMode('quiz')
    setMistakes(0)
    void w.hideCharacter()
    if (lv === 'blind') void w.hideOutline()
    else void w.showOutline()
    void w.quiz({
      showHintAfterMisses: 3,
      onMistake: (d) => setMistakes(d.totalMistakes),
      onComplete: (s) => {
        setMistakes(s.totalMistakes)
        setMode('done')
        if (lv === 'blind') void w.showOutline()
        doneCb.current?.(s.totalMistakes)
      },
    })
  }

  const replay = () => {
    const w = writer.current
    if (!w) return
    w.cancelQuiz()
    setMode('watch')
    void w.showOutline()
    void w.showCharacter()
    void w.animateCharacter()
  }

  const quiz = (lv: QuizLevel = level) => {
    const w = writer.current
    if (w) startQuiz(w, lv)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative rounded-2xl border-2 border-brand-200 bg-white dark:border-stone-700 dark:bg-stone-900" style={{ width: size + 4, height: size + 4 }}>
        {/* Khung 田字格: đường chéo và đường giữa nét đứt */}
        <svg className="pointer-events-none absolute inset-0" width={size} height={size} aria-hidden>
          <g stroke="currentColor" className="text-brand-200 dark:text-stone-700" strokeDasharray="5 5" strokeWidth="1">
            <line x1="0" y1={size / 2} x2={size} y2={size / 2} />
            <line x1={size / 2} y1="0" x2={size / 2} y2={size} />
            <line x1="0" y1="0" x2={size} y2={size} />
            <line x1={size} y1="0" x2="0" y2={size} />
          </g>
        </svg>
        <div ref={host} className="relative" data-testid="stroke-box" aria-label={char} role="img" />
        {failed && <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-stone-500">{vi.lesson.stroke.noData}</p>}
      </div>
      {!failed && !hideButtons && (
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn-secondary" onClick={replay}>
            <Play size={16} aria-hidden /> {vi.lesson.stroke.replay}
          </button>
          {practice && (
            <button type="button" className="btn-primary" onClick={() => quiz()}>
              <PenLine size={16} aria-hidden /> {vi.lesson.stroke.practice}
            </button>
          )}
        </div>
      )}
      {mode === 'quiz' && (
        <p className="max-w-xs text-center text-xs text-stone-500">{level === 'blind' && autoQuiz ? vi.lesson.stroke.blindHint : vi.lesson.stroke.practiceHint}</p>
      )}
      {mode === 'done' && (
        <p className="text-center text-sm font-semibold text-brand-700 dark:text-brand-300" data-testid="stroke-done">
          {vi.lesson.stroke.done(mistakes)}
        </p>
      )}
    </div>
  )
}
