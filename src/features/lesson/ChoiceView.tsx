import { CheckCircle2, Volume2, XCircle } from 'lucide-react'
import type { ChoiceItem } from '../../content/types'
import type { AnswerRecord } from '../../db/types'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { ReportButton } from '../common/ReportButton'

const hasHan = (s: string) => /[一-鿿]/.test(s)

export function ChoiceView({
  item,
  answer,
  onChoose,
  onSpeak,
  contentId,
}: {
  item: ChoiceItem
  answer: AnswerRecord | undefined
  onChoose: (i: number) => void
  onSpeak: () => void
  contentId: string
}) {
  const { showPinyin } = useSettings()
  const audioOnly = !!item.audio && !item.zh
  return (
    <div className="card">
      <p className="text-lg font-semibold">{item.prompt}</p>
      {(item.zh || item.audio) && (
        <div className="mt-4 flex flex-col items-center gap-2">
          {item.zh && (
            <>
              {showPinyin && item.pinyin && <div className="text-stone-500">{item.pinyin}</div>}
              <div className="font-han text-4xl">{item.zh}</div>
            </>
          )}
          <button type="button" className={audioOnly ? 'btn-primary px-6 py-4' : 'btn-secondary'} onClick={onSpeak} title={`${vi.common.listen} (Space)`}>
            <Volume2 size={audioOnly ? 24 : 18} aria-hidden /> {vi.common.listen}
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="group" aria-label="Đáp án">
        {item.options.map((opt, idx) => {
          const chosen = answer?.choice === idx
          const isAnswer = idx === item.answer
          const state = !answer ? 'idle' : isAnswer ? 'right' : chosen ? 'wrong' : 'dim'
          return (
            <button
              key={idx}
              type="button"
              disabled={!!answer}
              onClick={() => onChoose(idx)}
              data-testid={`option-${idx + 1}`}
              className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${
                state === 'idle'
                  ? 'border-stone-200 hover:border-brand-500 hover:bg-brand-50 dark:border-stone-700 dark:hover:bg-stone-800'
                  : state === 'right'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : state === 'wrong'
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/40'
                      : 'border-stone-200 opacity-60 dark:border-stone-700'
              }`}
            >
              <span className="kbd">{idx + 1}</span>
              <span className={hasHan(opt) ? 'font-han text-xl' : ''}>{opt}</span>
            </button>
          )
        })}
      </div>

      {answer && (
        <div
          className={`mt-5 flex gap-3 rounded-xl p-4 ${answer.correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200'}`}
          data-testid="feedback"
        >
          {answer.correct ? <CheckCircle2 aria-hidden /> : <XCircle aria-hidden />}
          <div>
            <div className="font-semibold">{answer.correct ? vi.lesson.correct : vi.lesson.wrong}</div>
            {!answer.correct && (
              <div className="mt-1">
                {vi.lesson.answerIs} <span className="font-han">{item.options[item.answer]}</span>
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
