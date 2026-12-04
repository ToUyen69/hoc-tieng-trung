import { useEffect, useState, type ReactNode } from 'react'
import { playFeedback } from '../../lib/sound'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'

/**
 * Câu trắc nghiệm gọn cho khu luyện: bấm hoặc phím 1–4 để chọn, tô xanh/đỏ, báo kết quả một lần.
 * keys=false khi trên trang có nhiều câu cùng lúc (tránh phím 1–4 chọn nhầm câu).
 */
export function ChoiceQuestion({
  options,
  answer,
  onAnswer,
  render = (o) => o,
  han = false,
  keys = true,
  testId = 'choice',
}: {
  options: string[]
  answer: number
  onAnswer: (correct: boolean, picked: number) => void
  render?: (o: string) => ReactNode
  han?: boolean
  keys?: boolean
  testId?: string
}) {
  const [picked, setPicked] = useState<number | null>(null)
  const choose = (i: number) => {
    if (picked != null) return
    setPicked(i)
    void playFeedback(i === answer)
    onAnswer(i === answer, i)
  }
  useEffect(() => {
    if (!keys) return
    const onKey = (e: KeyboardEvent) => {
      if (anyModalOpen() || isTypingTarget(e.target) || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= options.length) {
        e.preventDefault()
        choose(n - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div className="grid gap-2 sm:grid-cols-2" data-testid={testId}>
      {options.map((o, i) => {
        const state = picked == null ? '' : i === answer ? 'right' : i === picked ? 'wrong' : 'dim'
        return (
          <button
            key={i}
            type="button"
            onClick={() => choose(i)}
            disabled={picked != null}
            data-testid={`${testId}-opt-${i + 1}`}
            data-state={state}
            className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-left transition ${han ? 'font-han text-xl' : ''} ${
              state === 'right'
                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                : state === 'wrong'
                  ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40'
                  : state === 'dim'
                    ? 'border-brand-100 opacity-50 dark:border-stone-800'
                    : 'border-brand-100 bg-white/70 hover:border-brand-300 dark:border-stone-700 dark:bg-stone-900/60'
            }`}
          >
            {keys && <kbd className="font-sans text-xs text-stone-400">{i + 1}</kbd>}
            <span>{render(o)}</span>
          </button>
        )
      })}
    </div>
  )
}
