import { useEffect, useRef, useState } from 'react'
import { Drama, Eye, Pause, Play, Volume2 } from 'lucide-react'
import type { DialogueItem } from '../../content/types'
import { playSound } from '../../lib/audio'
import { stopSpeaking } from '../../lib/tts'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { SentenceText } from '../common/HanziText'
import { ReportButton } from '../common/ReportButton'

/** Hội thoại: bật/tắt pinyin, Hán Việt, bản dịch; nghe từng câu hoặc cả bài; chạm từ để tra; nhập vai */
export function DialogueView({ item, contentId }: { item: DialogueItem; contentId: string }) {
  const t = vi.lesson.dialogue
  const s = vi.lesson.sentence
  const settings = useSettings()
  const [py, setPy] = useState(settings.showPinyin)
  const [hv, setHv] = useState(false)
  const [tr, setTr] = useState(true)
  const [playing, setPlaying] = useState<number | null>(null)
  const run = useRef(0)
  const speakers = [...new Set(item.lines.map((l) => l.speaker))]

  // Nhập vai: role = người bạn đóng; step = câu đang tới
  const [role, setRole] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => () => stopSpeaking(), [])

  async function playFrom(start: number, only = false) {
    const id = ++run.current
    for (let i = start; i < item.lines.length; i++) {
      if (run.current !== id) return
      setPlaying(i)
      await playSound(item.lines[i].zh)
      if (only) break
    }
    if (run.current === id) setPlaying(null)
  }
  function stop() {
    run.current++
    stopSpeaking()
    setPlaying(null)
  }

  // Khi tới câu của bạn diễn → máy đọc rồi tự sang câu tiếp
  useEffect(() => {
    if (!role || step >= item.lines.length) return
    const line = item.lines[step]
    if (line.speaker === role) return
    const id = ++run.current
    setPlaying(step)
    void playSound(line.zh).then(() => {
      if (run.current !== id) return
      setPlaying(null)
      setStep((x) => x + 1)
    })
  }, [role, step, item.lines])

  function startRole(r: string) {
    stop()
    setRole(r)
    setStep(0)
    setRevealed(false)
  }

  const visible = role ? item.lines.slice(0, Math.min(step + 1, item.lines.length)) : item.lines

  return (
    <div className="space-y-4" data-testid="dialogue">
      <section className="card">
        <h2 className="text-xl font-bold">{item.title}</h2>
        {item.scene && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{item.scene}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Toggle on={py} set={setPy} label={s.pinyin} />
          <Toggle on={hv} set={setHv} label={s.hanViet} />
          <Toggle on={tr} set={setTr} label={s.translation} />
          {!role &&
            (playing == null ? (
              <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => void playFrom(0)}>
                <Play size={14} aria-hidden /> {t.playAll}
              </button>
            ) : (
              <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={stop}>
                <Pause size={14} aria-hidden /> {t.stop}
              </button>
            ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Drama size={16} className="text-brand-500" aria-hidden />
          <span className="font-semibold">{t.roleplay}:</span>
          {speakers.map((sp) => (
            <button key={sp} type="button" className={`btn px-3 py-1 text-xs ${role === sp ? 'btn-primary' : 'btn-ghost border border-brand-200 dark:border-stone-700'}`} onClick={() => startRole(sp)}>
              {t.roleplayAs(sp)}
            </button>
          ))}
          {role && (
            <button type="button" className="btn-ghost px-3 py-1 text-xs" onClick={() => (stop(), setRole(null))}>
              {t.exit}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-stone-400">{s.tapHint}</p>
      </section>

      <ol className="space-y-3">
        {visible.map((line, i) => {
          const mine = role != null && line.speaker === role
          const hidden = mine && i === step && !revealed
          return (
            <li
              key={i}
              className={`card flex gap-3 ${playing === i ? 'border-brand-400' : ''} ${mine ? 'bg-brand-50/70 dark:bg-stone-800' : ''}`}
              data-testid={`dialogue-line-${i}`}
            >
              <div className="flex shrink-0 flex-col items-center gap-1">
                <span className="rounded-full bg-lilac-100 px-2 py-0.5 text-xs font-semibold text-lilac-700 dark:bg-stone-700 dark:text-lilac-200">{line.speaker}</span>
                <button type="button" className="btn-ghost p-2" onClick={() => (stop(), void playFrom(i, true))} aria-label={`${vi.common.listen}: ${line.zh}`}>
                  <Volume2 size={18} />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                {hidden ? (
                  <div>
                    <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">{t.yourTurn}</p>
                    <p className="mt-1 text-lg">{line.vi}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setRevealed(true)}>
                        <Eye size={14} aria-hidden /> {t.showLine}
                      </button>
                      <button type="button" className="btn-primary px-3 py-1.5 text-xs" onClick={() => (setRevealed(false), setStep(step + 1))}>
                        {t.saidIt}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <SentenceText sentence={line} showPinyin={py} showHanViet={hv} />
                    {tr && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{line.vi}</p>}
                    {mine && i === step && (
                      <button type="button" className="btn-primary mt-2 px-3 py-1.5 text-xs" onClick={() => (setRevealed(false), setStep(step + 1))}>
                        {t.saidIt}
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {role && step >= item.lines.length && <p className="card text-center font-semibold">{t.done}</p>}
      <ReportButton contentId={contentId} />
    </div>
  )
}

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => set(!on)}
      className={`rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors ${on ? 'border-brand-400 bg-brand-500 text-white' : 'border-brand-200 bg-white text-brand-800 dark:border-stone-700 dark:bg-stone-900 dark:text-brand-100'}`}
    >
      {label}
    </button>
  )
}
