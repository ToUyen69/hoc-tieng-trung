import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2 } from 'lucide-react'
import { getMeta } from '../../db/db'
import { LEVELS, loadStories, useLoad } from '../../data/load'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { Mochi } from '../common/Mochi'
import { LevelChips, useLevel } from '../practice/ui'

export type StoriesRead = Record<string, { correct: number; total: number; at: number }>
export const useStoriesRead = () => useLiveQuery(async () => (await getMeta<StoriesRead>('storiesRead')) ?? {}, [])

export function StoryListPage() {
  const t = vi.stories
  const [level, setLevel] = useLevel()
  const data = useLoad(async () => {
    const all = await Promise.all(LEVELS.map(loadStories))
    return { stories: all[level - 1], available: LEVELS.filter((_, i) => all[i].length > 0) }
  }, [level])
  const read = useStoriesRead()

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <LevelChips value={level} onChange={setLevel} available={data.status === 'ok' ? data.data.available : [1]} />
        <span className="text-xs text-stone-500">{t.pinyinRule(level)}</span>
        {data.status === 'ok' && read && (
          <span className="ml-auto text-sm text-stone-500" data-testid="stories-count">
            {t.count(data.data.stories.filter((s) => read[s.id]).length, data.data.stories.length)}
          </span>
        )}
      </div>
      {data.status === 'loading' && <p className="text-stone-500">{vi.common.loading}</p>}
      {data.status === 'ok' && data.data.stories.length === 0 && (
        <div className="card flex items-center gap-4">
          <Mochi size={64} mood="sleepy" />
          <p>{t.empty}</p>
        </div>
      )}
      {data.status === 'ok' && (
        <ul className="grid gap-3 sm:grid-cols-2" data-testid="story-list">
          {data.data.stories.map((s) => {
            const r = read?.[s.id]
            return (
              <li key={s.id}>
                <Link to={`/truyen/${s.id}`} className="card flex h-full items-start gap-3 transition hover:-translate-y-0.5 hover:border-brand-200" data-testid={`story-${s.id}`}>
                  <span className="text-4xl" aria-hidden>
                    {s.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-han block text-xl">{s.title}</span>
                    <span className="block text-sm text-stone-600 dark:text-stone-300">{s.titleVi}</span>
                    <span className="mt-1 flex flex-wrap gap-2 text-xs text-stone-500">
                      <span>{t.chars(s.charCount)}</span>
                      {s.afterLesson && <span>· {t.after(s.afterLesson)}</span>}
                    </span>
                  </span>
                  {r && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" title={t.score(r.correct, r.total)}>
                      <CheckCircle2 size={12} aria-hidden /> {t.read}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-stone-400">{t.aiNote}</p>
    </>
  )
}
