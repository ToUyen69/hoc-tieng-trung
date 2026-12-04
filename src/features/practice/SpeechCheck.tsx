import { useEffect, useRef, useState } from 'react'
import { Mic, Square, ThumbsDown, ThumbsUp } from 'lucide-react'
import { bestScore, recognitionAvailability, recognizeOnce, type SpeechScore } from '../../lib/speech'
import { vi } from '../../i18n/vi'

type State = { kind: 'idle' } | { kind: 'listening' } | { kind: 'scored'; result: SpeechScore & { heard: string } } | { kind: 'error'; error: string }

/**
 * Chấm phát âm bằng nhận dạng giọng nói (zh-CN): tô đỏ chữ máy chưa nghe ra, cho điểm phần trăm.
 * Không có mạng hoặc trình duyệt không hỗ trợ → tự đánh giá.
 */
export function SpeechCheck({ target, onResult }: { target: string; onResult?: (correct: boolean) => void }) {
  const t = vi.speaking
  const [avail, setAvail] = useState(recognitionAvailability)
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [self, setSelf] = useState<boolean | null>(null)
  const cancel = useRef<() => void>(() => {})

  useEffect(() => {
    const update = () => setAvail(recognitionAvailability())
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
      cancel.current()
    }
  }, [])

  const start = () => {
    setState({ kind: 'listening' })
    cancel.current = recognizeOnce((r) => {
      if ('error' in r) {
        if (r.error === 'network') setAvail('offline')
        setState(r.error === 'aborted' ? { kind: 'idle' } : { kind: 'error', error: r.error })
        return
      }
      const result = bestScore(target, r.alternatives)
      setState({ kind: 'scored', result })
      onResult?.(result.score >= 0.8)
    })
  }

  const selfRate = (ok: boolean) => {
    setSelf(ok)
    onResult?.(ok)
  }

  const canAuto = avail === 'ok'
  const showSelf = !canAuto || state.kind === 'error'

  return (
    <div className="flex flex-col items-center gap-3" data-testid="speech-check">
      {canAuto && (
        <div className="flex gap-2">
          {state.kind === 'listening' ? (
            <button type="button" className="btn-primary animate-pulse" onClick={() => cancel.current()}>
              <Square size={18} aria-hidden /> {t.stop}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={start} data-testid="speech-start">
              <Mic size={18} aria-hidden /> {t.check}
            </button>
          )}
        </div>
      )}
      {state.kind === 'listening' && <p className="text-sm text-brand-700 dark:text-brand-300">{t.listening}</p>}
      {!canAuto && (
        <p className="max-w-md rounded-2xl bg-amber-50 p-3 text-center text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" data-testid="speech-fallback">
          {avail === 'offline' ? t.offline : t.unsupported}
        </p>
      )}
      {state.kind === 'error' && canAuto && <p className="max-w-md text-center text-sm text-amber-800 dark:text-amber-200">{t.errors[state.error] ?? t.errors.other}</p>}

      {state.kind === 'scored' && (
        <div className="text-center" data-testid="speech-result">
          <p className="font-han text-3xl tracking-wide">
            {state.result.marks.map((m, i) => (
              <span key={i} className={m.ok ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 underline decoration-wavy dark:text-rose-300'}>
                {m.char}
              </span>
            ))}
          </p>
          <p className="mt-1 text-lg font-bold">{t.score(Math.round(state.result.score * 100))}</p>
          <p className="text-sm">{state.result.score >= 0.9 ? t.great : state.result.score >= 0.6 ? t.okay : t.again}</p>
          <p className="mt-1 text-xs text-stone-500">{t.heard(state.result.heard || '—')}</p>
        </div>
      )}

      {showSelf && (
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-semibold text-stone-500">{t.selfTitle}</span>
          <div className="flex gap-2">
            <button type="button" className={`btn px-3 py-1.5 text-sm ${self === true ? 'btn-primary' : 'btn-secondary'}`} onClick={() => selfRate(true)} data-testid="self-good">
              <ThumbsUp size={14} aria-hidden /> {t.selfGood}
            </button>
            <button type="button" className={`btn px-3 py-1.5 text-sm ${self === false ? 'btn-primary' : 'btn-secondary'}`} onClick={() => selfRate(false)}>
              <ThumbsDown size={14} aria-hidden /> {t.selfBad}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
