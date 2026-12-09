import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, Circle, Search, Star } from 'lucide-react'
import { db } from '../../db/db'
import { loadGrammar, useLoad } from '../../data/load'
import type { HskLevel } from '../../data/types'
import { listLessons } from '../../content'
import type { GrammarPoint } from '../../content/types'
import type { GrammarProgress } from '../../db/types'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'

type Filter = 'all' | 'todo' | 'mastered'

export function GrammarListPage() {
  const t = vi.grammarLib
  const [params, setParams] = useSearchParams()
  const level = (Number(params.get('cap')) || 1) as HskLevel
  const data = useLoad(() => loadGrammar(level), [level])
  const progress = useLiveQuery(() => db.grammarProgress.toArray(), []) ?? []
  const byId = new Map(progress.map((p) => [p.grammarId, p]))
  const [filter, setFilter] = useState<Filter>('all')
  const [group, setGroup] = useState<'lesson' | 'category'>('lesson')
  const [q, setQ] = useState('')

  const points = data.status === 'ok' ? data.data : []
  const shown = points.filter((g) => {
    const m = byId.get(g.id)?.mastered
    if (filter === 'todo' && m) return false
    if (filter === 'mastered' && !m) return false
    const query = q.trim().toLowerCase()
    return !query || `${g.no} ${g.title} ${g.summary} ${g.official.item}`.toLowerCase().includes(query)
  })
  const groups = useMemo(() => {
    const out: { name: string; items: GrammarPoint[] }[] = []
    if (group === 'lesson') {
      for (const l of listLessons(level)) out.push({ name: l.title, items: shown.filter((g) => g.lessonId === l.id) })
    } else {
      for (const g of shown) {
        const name = g.category.split(' › ')[0]
        let bucket = out.find((b) => b.name === name)
        if (!bucket) out.push((bucket = { name, items: [] }))
        bucket.items.push(g)
      }
    }
    return out.filter((b) => b.items.length)
  }, [shown, group, level])
  const masteredCount = points.filter((g) => byId.get(g.id)?.mastered).length

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {([1, 2, 3] as HskLevel[]).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={level === l}
            onClick={() => setParams(l === 1 ? {} : { cap: String(l) }, { replace: true })}
            data-testid={`grammar-level-${l}`}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${level === l ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-800 hover:bg-brand-100 dark:bg-stone-800 dark:text-brand-100'}`}
          >
            {t.level(l)}
          </button>
        ))}
        {points.length > 0 && (
          <span className="ml-auto text-sm font-semibold text-brand-700 dark:text-brand-300" data-testid="grammar-count">
            {t.count(masteredCount, points.length)}
          </span>
        )}
      </div>
      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-full border-2 border-brand-100 px-3 py-1.5 dark:border-stone-700">
          <Search size={16} className="text-stone-400" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="w-full bg-transparent outline-none" aria-label={t.search} />
        </label>
        <Chips value={filter} set={setFilter} options={t.filters} />
        <Chips value={group} set={setGroup} options={t.groupBy} />
      </div>

      {data.status === 'loading' && <p className="text-stone-500">{vi.common.loading}</p>}
      {data.status === 'error' && <p className="text-red-600">{t.loadFailed}</p>}
      {data.status === 'ok' && !groups.length && <p className="text-stone-500">{t.empty}</p>}
      <div className="space-y-4">
        {groups.map((g) => (
          <section key={g.name} className="card">
            <h2 className="mb-2 font-bold">{g.name}</h2>
            <ul className="divide-y divide-brand-50 dark:divide-stone-800">
              {g.items.map((p) => (
                <Row key={p.id} point={p} progress={byId.get(p.id)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

function Row({ point, progress }: { point: GrammarPoint; progress: GrammarProgress | undefined }) {
  const t = vi.grammarLib
  const Icon = progress?.mastered ? Star : progress?.learned ? CheckCircle2 : Circle
  return (
    <li>
      <Link to={`/ngu-phap/${point.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand-700" data-testid={`grammar-${point.id}`}>
        <Icon size={18} className={progress?.mastered || progress?.learned ? 'shrink-0 text-brand-500' : 'shrink-0 text-brand-200'} aria-hidden />
        <span className="w-7 shrink-0 text-right text-xs text-stone-400">{point.no}</span>
        <span className="min-w-0 flex-1">
          <span className="font-medium">{point.title}</span>
          <span className="block truncate text-sm text-stone-500">{point.summary}</span>
        </span>
        {progress?.mastered ? (
          <span className="shrink-0 text-xs font-semibold text-brand-600">{t.mastered}</span>
        ) : progress?.learned ? (
          <span className="shrink-0 text-xs text-stone-400">{t.learned}</span>
        ) : null}
      </Link>
    </li>
  )
}

function Chips<K extends string>({ value, set, options }: { value: K; set: (k: K) => void; options: Record<K, string> }) {
  return (
    <div className="flex gap-1" role="group">
      {(Object.keys(options) as K[]).map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => set(k)}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${value === k ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-800 hover:bg-brand-100 dark:bg-stone-800 dark:text-brand-100'}`}
        >
          {options[k]}
        </button>
      ))}
    </div>
  )
}
