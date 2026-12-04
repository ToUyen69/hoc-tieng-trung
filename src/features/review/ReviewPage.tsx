import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, Settings as SettingsIcon } from 'lucide-react'
import { db } from '../../db/db'
import { buildQueue, reviewCard } from '../../db/srs'
import type { SrsCard } from '../../db/types'
import type { Word } from '../../data/types'
import { useLoad } from '../../data/load'
import { getWordMap, useSrsCounts } from '../../lib/srsActions'
import { forecast, type Rating } from '../../lib/srs'
import { useSettings } from '../../lib/settings'
import { sessionTracker } from '../../lib/session'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { Mochi } from '../common/Mochi'
import { ReviewCardView } from './ReviewCardView'
import { StudyPlan } from './StudyPlan'

/** Thẻ đang học ngắn hạn (hẹn trong 20 phút) được xếp lại vào cuối lượt */
const LEARN_AHEAD = 20 * 60_000

export function ReviewPage() {
  const [params] = useSearchParams()
  const max = Number(params.get('max')) || Infinity
  const back = params.get('ve')
  const settings = useSettings()
  const words = useLoad(getWordMap, [])
  const [queue, setQueue] = useState<SrsCard[] | null>(null)
  const [done, setDone] = useState(0)
  const [running, setRunning] = useState(false)

  const start = useCallback(async () => {
    const [q, ws] = await Promise.all([buildQueue(settings.newWordsPerDay), getWordMap()])
    // bỏ qua thẻ của từ không còn trong dữ liệu
    setQueue([...q.due, ...q.fresh].filter((c) => ws.has(c.itemId)).slice(0, max))
    setDone(0)
    setRunning(true)
  }, [settings.newWordsPerDay, max])

  // Mở từ bài học (?max=) thì vào thẳng lượt ôn
  useEffect(() => {
    if (params.get('max')) void start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function rate(r: Rating) {
    if (!queue?.length) return
    const [cur, ...rest] = queue
    const next = await reviewCard(cur.key, r)
    void sessionTracker.addXp(r > 1 ? 2 : 1)
    setDone((d) => d + 1)
    setQueue(next.due - Date.now() <= LEARN_AHEAD ? [...rest, next] : rest)
  }

  if (running && queue && words.status === 'ok') {
    const cur = queue[0]
    const word = cur && words.data.get(cur.itemId)
    if (!cur || !word) return <Finished done={done} back={back} onAgain={() => void start()} />
    return (
      <>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold">{vi.review.title}</h1>
          <span className="text-sm text-stone-500" data-testid="review-progress">
            {vi.review.progress(done, queue.length)}
          </span>
        </div>
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-brand-100 dark:bg-stone-800">
          <div className="h-full rounded-full bg-brand-400 transition-all" style={{ width: `${(done / (done + queue.length)) * 100}%` }} />
        </div>
        <ReviewCardView key={`${cur.key}:${done}`} card={cur} word={word as Word} onRate={rate} />
      </>
    )
  }

  return <Overview onStart={() => void start()} />
}

function Overview({ onStart }: { onStart: () => void }) {
  const t = vi.review
  const settings = useSettings()
  const counts = useSrsCounts()
  const cards = useLiveQuery(() => db.srsCards.toArray(), [])
  const fc = cards ? forecast(cards, Date.now(), 7) : []
  const peak = Math.max(1, ...fc.map((f) => f.count))
  const freshToday = counts ? Math.min(counts.fresh, settings.newWordsPerDay) : 0
  const nothing = counts && counts.due === 0 && freshToday === 0

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card flex flex-col items-center gap-3 text-center md:col-span-2">
          <Mochi size={84} mood={nothing ? 'cheer' : 'happy'} />
          {counts && counts.total === 0 ? (
            <p className="max-w-md text-stone-600 dark:text-stone-300">{t.nothingNoCards}</p>
          ) : nothing ? (
            <p className="font-semibold">{t.nothing}</p>
          ) : (
            <>
              <div className="flex gap-6">
                <div>
                  <div className="text-3xl font-bold text-brand-600 dark:text-brand-300" data-testid="due-count">
                    {counts?.due ?? '…'}
                  </div>
                  <div className="text-sm text-stone-500">{t.dueToday}</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-lilac-700 dark:text-lilac-200" data-testid="new-count">
                    {freshToday}
                  </div>
                  <div className="text-sm text-stone-500">{t.newToday}</div>
                </div>
              </div>
              <button type="button" className="btn-primary" onClick={onStart} data-testid="start-review">
                {t.start}
              </button>
            </>
          )}
          <Link to="/cai-dat" className="btn-ghost px-2 text-xs">
            <SettingsIcon size={14} aria-hidden /> {t.settings} ({settings.newWordsPerDay})
          </Link>
        </section>

        <section className="card">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <CalendarDays size={18} className="text-brand-500" aria-hidden /> {t.forecast}
          </h2>
          <div className="flex h-32 items-end gap-2" data-testid="forecast">
            {fc.map((f, i) => (
              <div key={f.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-semibold">{f.count}</span>
                <div className="w-full rounded-t-lg bg-brand-300 dark:bg-brand-700" style={{ height: `${(f.count / peak) * 80 + 2}px` }} />
                <span className="text-[10px] text-stone-500">{i === 0 ? t.today : f.day.slice(8) + '/' + f.day.slice(5, 7)}</span>
              </div>
            ))}
          </div>
        </section>

        <StudyPlan />
      </div>
    </>
  )
}

function Finished({ done, back, onAgain }: { done: number; back: string | null; onAgain: () => void }) {
  const t = vi.review
  return (
    <div className="card flex flex-col items-center gap-3 text-center" data-testid="review-done">
      <Mochi size={110} mood="cheer" className="animate-float" />
      <h1 className="text-2xl font-bold">{t.doneTitle}</h1>
      <p>{done > 0 ? t.doneLine(done) : t.nothing}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {back ? (
          <Link to={back} className="btn-primary">
            {t.backToLesson}
          </Link>
        ) : (
          <Link to="/" className="btn-primary">
            {vi.nav.home}
          </Link>
        )}
        <button type="button" className="btn-secondary" onClick={onAgain}>
          {t.again}
        </button>
      </div>
    </div>
  )
}
