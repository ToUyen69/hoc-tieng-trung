import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import type { HskLevel } from '../../data/types'
import { vi } from '../../i18n/vi'

/** Thanh tab lưu trong ?muc= để mở lại đúng chỗ */
export function useTab<T extends string>(keys: readonly T[], param = 'muc'): [T, (k: T) => void] {
  const [params, setParams] = useSearchParams()
  const cur = (keys.includes(params.get(param) as T) ? params.get(param) : keys[0]) as T
  const set = (k: T) => {
    const next = new URLSearchParams(params)
    next.set(param, k)
    setParams(next, { replace: true })
  }
  return [cur, set]
}

export function useLevel(): [HskLevel, (l: HskLevel) => void] {
  const [params, setParams] = useSearchParams()
  const lv = (Number(params.get('cap')) || 1) as HskLevel
  return [
    lv,
    (l) => {
      const next = new URLSearchParams(params)
      next.set('cap', String(l))
      setParams(next, { replace: true })
    },
  ]
}

export function Tabs<T extends string>({ value, labels, onChange }: { value: T; labels: Record<T, string>; onChange: (k: T) => void }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="tablist">
      {(Object.keys(labels) as T[]).map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          data-testid={`tab-${k}`}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold ${value === k ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200'}`}
        >
          {labels[k]}
        </button>
      ))}
    </div>
  )
}

/** Chọn cấp HSK. available: các cấp đã có nội dung */
export function LevelChips({ value, onChange, available = [1, 2, 3] }: { value: HskLevel; onChange: (l: HskLevel) => void; available?: number[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {([1, 2, 3] as HskLevel[]).map((l) => {
        const ok = available.includes(l)
        return (
          <button
            key={l}
            type="button"
            disabled={!ok}
            aria-pressed={value === l}
            title={ok ? undefined : vi.practice.levelSoon(l)}
            onClick={() => onChange(l)}
            data-testid={`level-${l}`}
            className={`rounded-full border-2 px-3 py-1 text-xs font-semibold disabled:opacity-40 ${value === l ? 'border-brand-400 bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200' : 'border-brand-100 text-stone-600 dark:border-stone-700 dark:text-stone-300'}`}
          >
            {vi.practice.level(l)}
          </button>
        )
      })}
    </div>
  )
}

export function Feedback({ ok, children }: { ok: boolean; children?: ReactNode }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-2xl p-3 text-sm ${ok ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100' : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100'}`}
      data-testid="practice-feedback"
    >
      {ok ? <CheckCircle2 size={18} className="shrink-0" aria-hidden /> : <XCircle size={18} className="shrink-0" aria-hidden />}
      <div>
        <div className="font-semibold">{ok ? vi.practice.correct : vi.practice.wrong}</div>
        {children}
      </div>
    </div>
  )
}

export function Tally({ correct, total }: { correct: number; total: number }) {
  if (!total) return null
  return (
    <span className="text-sm text-stone-500" data-testid="tally">
      {vi.practice.done(correct, total)}
    </span>
  )
}
