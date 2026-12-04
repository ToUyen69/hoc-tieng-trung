import { Mic, Play, Snail, Square, Volume2 } from 'lucide-react'
import { playSound } from '../../lib/audio'
import { useRecorder } from '../../lib/recorder'
import { splitPinyin, toMarked, tonesOf } from '../../lib/pinyin'
import { vi } from '../../i18n/vi'
import { ToneGraph } from './ToneGraph'

/** Nghe mẫu → ghi âm → nghe lại giọng mình → so đồ thị thanh điệu. Chạy offline, không chấm điểm. */
export function SpeakPanel({ audio, pinyin, tones }: { audio: string; pinyin: string; tones?: number[] }) {
  const t = vi.lesson.speak
  const syllables = splitPinyin(pinyin)
  const toneList = tones ?? tonesOf(pinyin)
  const rec = useRecorder(Math.min(6, 1.6 + syllables.length * 0.7))

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn-secondary" onClick={() => void playSound(audio)} title={`${t.listen} (Space)`}>
          <Volume2 size={18} aria-hidden /> {t.listen}
        </button>
        <button type="button" className="btn-ghost" onClick={() => void playSound(audio, { rate: 0.6 })}>
          <Snail size={18} aria-hidden /> {t.slow}
        </button>
        {rec.status === 'recording' ? (
          <button type="button" className="btn-primary animate-pulse" onClick={rec.stop} data-testid="record-stop">
            <Square size={18} aria-hidden /> {t.stop}
          </button>
        ) : (
          rec.status !== 'unsupported' && (
            <button type="button" className="btn-primary" onClick={() => void rec.start()} data-testid="record-start">
              <Mic size={18} aria-hidden /> {t.record}
            </button>
          )
        )}
        {rec.audioUrl && (
          <button type="button" className="btn-secondary" onClick={() => void new Audio(rec.audioUrl!).play()}>
            <Play size={18} aria-hidden /> {t.playMine}
          </button>
        )}
      </div>

      {rec.status === 'recording' && (
        <div className="flex w-full max-w-xs items-center gap-2 text-sm text-brand-700 dark:text-brand-300">
          <span>{t.recording}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-brand-100 dark:bg-stone-700">
            <span className="block h-full rounded-full bg-brand-500 transition-[width]" style={{ width: `${Math.round(rec.level * 100)}%` }} />
          </span>
        </div>
      )}
      {rec.status === 'denied' && <Notice>{t.denied}</Notice>}
      {rec.status === 'unsupported' && <Notice>{t.unsupported}</Notice>}
      {rec.status === 'error' && <Notice>{t.error}</Notice>}
      {rec.status === 'done' && rec.points.length < 3 && <Notice>{t.noVoice}</Notice>}

      <ToneGraph tones={toneList} points={rec.points} labels={syllables.map(toMarked)} />
    </div>
  )
}

function Notice({ children }: { children: string }) {
  return <p className="max-w-md rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{children}</p>
}
