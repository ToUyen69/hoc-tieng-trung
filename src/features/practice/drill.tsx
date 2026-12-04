import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Volume2 } from 'lucide-react'
import type { Skill } from '../../db/types'
import { recordSkill } from '../../db/progress'
import { playSound } from '../../lib/audio'
import { stopSpeaking } from '../../lib/tts'
import { shuffle } from '../../lib/random'
import { vi } from '../../i18n/vi'
import { ChoiceQuestion } from './ChoiceQuestion'
import { Feedback, Tally } from './ui'

export const RATES = [0.6, 0.8, 1] as const

/** Nút nghe lại không giới hạn + chọn tốc độ 0.6/0.8/1 */
export function ListenBar({ sound, rate, setRate, auto = true }: { sound: string; rate: number; setRate: (r: number) => void; auto?: boolean }) {
  const t = vi.listening
  useEffect(() => {
    if (auto) void playSound(sound, { rate })
    return () => stopSpeaking()
    // chỉ tự phát khi đổi câu, không phát lại khi đổi tốc độ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound])
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-primary" onClick={() => (stopSpeaking(), void playSound(sound, { rate }))} data-testid="replay">
        <Volume2 size={18} aria-hidden /> {t.replay}
      </button>
      <span className="ml-1 text-xs text-stone-500">{t.speed}</span>
      {RATES.map((r) => (
        <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)} className={`rounded-full px-2 py-0.5 text-xs ${rate === r ? 'bg-brand-500 text-white' : 'bg-brand-50 dark:bg-stone-800'}`}>
          {r}x
        </button>
      ))}
    </div>
  )
}

export interface DrillQ {
  /** khóa duy nhất của câu (để ghi thống kê) */
  id: string
  /** âm cần nghe (chữ Hán hoặc khóa âm tiết); bỏ trống với câu đọc */
  sound?: string
  prompt: ReactNode
  options: string[]
  answer: number
  render?: (o: string) => ReactNode
  han?: boolean
  /** giải thích sau khi trả lời */
  explain?: ReactNode
}

/** Vòng luyện trắc nghiệm: tạo câu mới, ghi kết quả vào thống kê kỹ năng */
export function ChoiceDrill({ make, skill, prefix, deps = [] }: { make: () => DrillQ | null; skill: Skill; prefix: string; deps?: unknown[] }) {
  const [seed, setSeed] = useState(0)
  const [q, setQ] = useState<DrillQ | null>(null)
  const [result, setResult] = useState<boolean | null>(null)
  const [tally, setTally] = useState({ c: 0, n: 0 })
  const [rate, setRate] = useState(1)
  useEffect(() => {
    setQ(make())
    setResult(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, ...deps])
  if (!q) return <p className="text-stone-500">{vi.common.loading}</p>
  return (
    <div className="card space-y-4" data-testid="drill">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="font-semibold">{q.prompt}</div>
        <Tally correct={tally.c} total={tally.n} />
      </div>
      {q.sound && <ListenBar key={'l' + q.id + seed} sound={q.sound} rate={rate} setRate={setRate} />}
      <ChoiceQuestion
        key={'c' + q.id + seed}
        options={q.options}
        answer={q.answer}
        render={q.render}
        han={q.han}
        onAnswer={(ok) => {
          setResult(ok)
          setTally((x) => ({ c: x.c + (ok ? 1 : 0), n: x.n + 1 }))
          void recordSkill(skill, ok, `${prefix}:${q.id}`)
        }}
      />
      {result != null && (
        <>
          <Feedback ok={result}>{q.explain}</Feedback>
          <button type="button" className="btn-primary" onClick={() => setSeed((s) => s + 1)} data-testid="drill-next" autoFocus>
            {vi.practice.next} <ArrowRight size={16} aria-hidden />
          </button>
        </>
      )}
    </div>
  )
}

/** Chọn n phương án nhiễu khác đáp án, trộn và trả về chỉ số đúng */
export function withDistractors<T>(right: T, pool: readonly T[], n: number, key: (x: T) => string, rnd = Math.random): { options: T[]; answer: number } {
  const seen = new Set([key(right)])
  const others: T[] = []
  const shuffled = shuffle(pool, rnd)
  for (const x of shuffled) {
    if (others.length >= n) break
    if (seen.has(key(x))) continue
    seen.add(key(x))
    others.push(x)
  }
  const options = shuffle([right, ...others], rnd)
  return { options, answer: options.indexOf(right) }
}
