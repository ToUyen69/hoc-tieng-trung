import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Volume2, XCircle } from 'lucide-react'
import type { InputItem } from '../../content/types'
import type { AnswerRecord } from '../../db/types'
import { sameHanzi, samePinyin } from '../../lib/pinyin'
import { vi } from '../../i18n/vi'
import { ReportButton } from '../common/ReportButton'

export function checkInput(item: InputItem, value: string): boolean {
  return item.answers.some((a) => (item.mode === 'pinyin' ? samePinyin(value, a) : sameHanzi(value, a)))
}

export function InputView({
  item,
  answer,
  onSubmit,
  onSpeak,
  contentId,
}: {
  item: InputItem
  answer: AnswerRecord | undefined
  onSubmit: (value: string) => void
  onSpeak: () => void
  contentId: string
}) {
  const [value, setValue] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setValue('')
    ref.current?.focus()
  }, [item.id])

  return (
    <div className="card">
      <p className="text-lg font-semibold">{item.prompt}</p>
      {(item.zh || item.audio) && (
        <div className="mt-4 flex flex-col items-center gap-2">
          {item.zh && <div className="font-han text-4xl">{item.zh}</div>}
          {item.audio && (
            <button type="button" className={item.zh ? 'btn-secondary' : 'btn-primary px-6 py-4'} onClick={onSpeak} title={`${vi.common.listen} (Space)`}>
              <Volume2 size={item.zh ? 18 : 24} aria-hidden /> {vi.common.listen}
            </button>
          )}
        </div>
      )}
      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (!answer && value.trim()) onSubmit(value.trim())
        }}
      >
        <input
          ref={ref}
          value={answer ? String(answer.choice) : value}
          onChange={(e) => setValue(e.target.value)}
          disabled={!!answer}
          lang={item.mode === 'hanzi' ? 'zh-CN' : 'en'}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={vi.lesson.typeAnswer}
          aria-label={vi.lesson.typeAnswer}
          data-testid="answer-input"
          className={`min-w-0 flex-1 rounded-2xl border-2 bg-white px-4 py-3 text-lg outline-none focus:border-brand-400 dark:bg-stone-900 ${
            !answer ? 'border-brand-100 dark:border-stone-700' : answer.correct ? 'border-emerald-400' : 'border-rose-400'
          } ${item.mode === 'hanzi' ? 'font-han' : ''}`}
        />
        <button type="submit" className="btn-primary" disabled={!!answer || !value.trim()}>
          {vi.lesson.check}
        </button>
      </form>
      <p className="mt-2 text-xs text-stone-500">{item.hint ?? (item.mode === 'pinyin' ? vi.lesson.typePinyinHint : vi.lesson.typeHanziHint)}</p>

      {answer && (
        <div
          className={`mt-5 flex gap-3 rounded-2xl p-4 ${answer.correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'}`}
          data-testid="feedback"
        >
          {answer.correct ? <CheckCircle2 aria-hidden /> : <XCircle aria-hidden />}
          <div>
            <div className="font-display text-base font-bold">{answer.correct ? vi.lesson.correct : vi.lesson.wrong}</div>
            {!answer.correct && (
              <div className="mt-1">
                {vi.lesson.answerIs} <span className={item.mode === 'hanzi' ? 'font-han' : 'font-semibold'}>{item.answers[0]}</span>
              </div>
            )}
            <div className="mt-1 text-sm">{item.explain}</div>
          </div>
        </div>
      )}
      <div className="mt-4 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
