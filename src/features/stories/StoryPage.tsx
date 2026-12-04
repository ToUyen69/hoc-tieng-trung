import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pause, Play, Sparkles, Volume2 } from 'lucide-react'
import { getMeta, setMeta } from '../../db/db'
import { recordSkill } from '../../db/progress'
import { loadStory, useLoad } from '../../data/load'
import type { Story } from '../../content/types'
import { playSound } from '../../lib/audio'
import { stopSpeaking } from '../../lib/tts'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { SentenceText } from '../common/HanziText'
import { ReportButton } from '../common/ReportButton'
import { ChoiceQuestion } from '../practice/ChoiceQuestion'
import { RATES } from '../practice/drill'
import type { StoriesRead } from './StoryListPage'

export function StoryPage() {
  const { id = '' } = useParams()
  const story = useLoad(() => loadStory(id), [id])
  if (story.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (story.status === 'error' || !story.data) return <p>{vi.stories.notFound}</p>
  return <Reader key={story.data.id} story={story.data} />
}

function Reader({ story }: { story: Story }) {
  const t = vi.stories
  const s = vi.lesson.sentence
  const settings = useSettings()
  // Bỏ dần pinyin: HSK 1 hiện sẵn, HSK 2 chạm để xem, HSK 3 ẩn
  const [py, setPy] = useState(story.level === 1 && settings.showPinyin)
  const [hv, setHv] = useState(false)
  const [tr, setTr] = useState(false)
  const [rate, setRate] = useState<number>(1)
  const [playing, setPlaying] = useState<string | null>(null)
  const run = useRef(0)
  const lines = story.paragraphs.flat()

  useEffect(() => () => stopSpeaking(), [])

  async function playAll() {
    const id = ++run.current
    for (const l of lines) {
      if (run.current !== id) return
      setPlaying(l.zh)
      await playSound(l.zh, { rate })
    }
    if (run.current === id) setPlaying(null)
  }
  function stop() {
    run.current++
    stopSpeaking()
    setPlaying(null)
  }

  // Câu hỏi đọc hiểu
  const [answers, setAnswers] = useState<(boolean | null)[]>(() => story.questions.map(() => null))
  const done = answers.every((a) => a != null)
  const correct = answers.filter(Boolean).length
  useEffect(() => {
    if (!done) return
    void (async () => {
      const read = (await getMeta<StoriesRead>('storiesRead')) ?? {}
      read[story.id] = { correct, total: story.questions.length, at: Date.now() }
      await setMeta('storiesRead', read)
    })()
  }, [done, correct, story])

  return (
    <article className="space-y-4">
      <Link to={`/truyen?cap=${story.level}`} className="btn-ghost -ml-2 px-2 text-sm">
        <ArrowLeft size={16} aria-hidden /> {t.back}
      </Link>

      <header className="card">
        <div className="flex items-start gap-3">
          <span className="text-5xl" aria-hidden>
            {story.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <SentenceText sentence={story.titleSentence} showPinyin={py} showHanViet={hv} size="text-3xl" />
            <p className="mt-1 text-stone-600 dark:text-stone-300">{story.titleVi}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-lilac-100 px-2 py-0.5 text-xs font-semibold text-lilac-700 dark:bg-stone-800 dark:text-lilac-200" title={t.aiNote}>
            <Sparkles size={12} aria-hidden /> AI
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Toggle on={py} set={setPy} label={s.pinyin} testId="toggle-pinyin" />
          <Toggle on={hv} set={setHv} label={s.hanViet} />
          <Toggle on={tr} set={setTr} label={s.translation} testId="toggle-translation" />
          {playing == null ? (
            <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => void playAll()} data-testid="play-all">
              <Play size={14} aria-hidden /> {t.playAll}
            </button>
          ) : (
            <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={stop}>
              <Pause size={14} aria-hidden /> {t.stop}
            </button>
          )}
          <span className="ml-1 text-xs text-stone-500">{t.speed}</span>
          {RATES.map((r) => (
            <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)} className={`rounded-full px-2 py-0.5 text-xs ${rate === r ? 'bg-brand-500 text-white' : 'bg-brand-50 dark:bg-stone-800'}`}>
              {r}x
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone-400">
          {t.pinyinRule(story.level)} {s.tapHint}
        </p>
      </header>

      <section className="card space-y-5" data-testid="story-text">
        {story.paragraphs.map((p, k) => (
          <div key={k} className="space-y-3">
            {p.map((line) => (
              <div key={line.zh} className={`flex items-start gap-2 rounded-2xl p-1 transition-colors ${playing === line.zh ? 'bg-brand-50 dark:bg-stone-800' : ''}`}>
                <button type="button" className="btn-ghost mt-2 shrink-0 p-1.5" onClick={() => (stop(), void playSound(line.zh, { rate }))} aria-label={`${vi.common.listen}: ${line.zh}`}>
                  <Volume2 size={16} />
                </button>
                <div className="min-w-0">
                  <SentenceText sentence={line} showPinyin={py} showHanViet={hv} size="text-2xl" />
                  {tr && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{line.vi}</p>}
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>

      <section className="card space-y-4" data-testid="story-questions">
        <h2 className="font-bold">{t.questions}</h2>
        {story.questions.map((q, i) => (
          <div key={i} className="space-y-2">
            <p className="font-han text-xl">
              {i + 1}. {q.zh}
            </p>
            {(tr || answers[i] != null) && <p className="text-sm text-stone-500">{q.vi}</p>}
            <ChoiceQuestion
              options={q.options}
              answer={q.answer}
              han
              keys={false}
              testId={`q${i + 1}`}
              onAnswer={(ok) => {
                setAnswers((a) => a.map((x, j) => (j === i ? ok : x)))
                void recordSkill('reading', ok, `story:${story.id}:${i}`)
              }}
            />
          </div>
        ))}
        {done && (
          <p className="rounded-2xl bg-brand-50 p-3 text-center font-semibold dark:bg-stone-800" data-testid="story-done">
            {t.finish(correct, story.questions.length)}
          </p>
        )}
      </section>
      <ReportButton contentId={`story:${story.id}`} />
    </article>
  )
}

function Toggle({ on, set, label, testId }: { on: boolean; set: (v: boolean) => void; label: string; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => set(!on)}
      data-testid={testId}
      className={`rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors ${on ? 'border-brand-400 bg-brand-500 text-white' : 'border-brand-200 bg-white text-brand-800 dark:border-stone-700 dark:bg-stone-900 dark:text-brand-100'}`}
    >
      {label}
    </button>
  )
}
