import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2 } from 'lucide-react'
import { addNote, listEntries, removeEntry } from '../../db/notebook'
import type { NotebookEntry } from '../../db/types'
import { getLessonMeta } from '../../content'
import { lessonPath } from '../../db/progress'
import { addWordsToSrs } from '../../lib/srsActions'
import { formatDateTimeVi } from '../../lib/date'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { Mochi } from '../common/Mochi'

type Tab = NotebookEntry['kind']
const TABS: Tab[] = ['word', 'mistake', 'note']

export function NotebookPage() {
  const t = vi.notebook
  const [params, setParams] = useSearchParams()
  const tab = (TABS.includes(params.get('muc') as Tab) ? params.get('muc') : 'word') as Tab
  const entries = useLiveQuery(() => listEntries(tab), [tab])
  const counts = useLiveQuery(async () => Object.fromEntries(await Promise.all(TABS.map(async (k) => [k, (await listEntries(k)).length]))), [])
  const toast = useUi((s) => s.toast)

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {TABS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setParams({ muc: k }, { replace: true })}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200'}`}
            data-testid={`tab-${k}`}
          >
            {t.tabs[k]} {counts?.[k] ? `(${counts[k]})` : ''}
          </button>
        ))}
      </div>

      {tab === 'note' && <NoteInput />}
      {tab === 'word' && entries && entries.length > 0 && (
        <button
          type="button"
          className="btn-secondary mb-3 text-sm"
          onClick={async () => toast(vi.review.added(await addWordsToSrs(entries.map((e) => e.refId))), 'success')}
        >
          {t.reviewAll}
        </button>
      )}

      {entries && entries.length === 0 && (
        <div className="card flex items-center gap-4">
          <Mochi size={64} mood="think" className="shrink-0" />
          <p className="text-stone-600 dark:text-stone-300">{tab === 'word' ? t.emptyWord : tab === 'mistake' ? t.emptyMistake : t.emptyNote}</p>
        </div>
      )}

      <ul className="space-y-2" data-testid="notebook-list">
        {entries?.map((e) => (
          <li key={e.id} className="card flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Entry entry={e} />
              <div className="mt-1 text-xs text-stone-400">{formatDateTimeVi(e.createdAt)}</div>
            </div>
            <button type="button" className="btn-ghost p-2" aria-label={t.remove} title={t.remove} onClick={() => void removeEntry(e.id!)}>
              <Trash2 size={16} />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function Entry({ entry: e }: { entry: NotebookEntry }) {
  if (e.kind === 'word') {
    const [hanzi, ...rest] = e.text.split(' · ')
    return (
      <Link to={`/tu/${e.refId}`} className="flex items-center gap-3 hover:underline">
        <span className="font-han text-2xl">{hanzi}</span>
        <span className="text-sm text-stone-600 dark:text-stone-300">{rest.join(' · ')}</span>
      </Link>
    )
  }
  if (e.kind === 'mistake') {
    const lines = e.text.split('\n')
    const lessonId = e.refId.split(':')[0]
    const meta = getLessonMeta(lessonId)
    return (
      <div className="text-sm">
        <div className="font-semibold">{lines[0]}</div>
        {lines[1] && <div className="text-stone-600 dark:text-stone-300">{lines[1]}</div>}
        {meta && (
          <Link to={lessonPath(meta.id)} className="text-xs text-brand-600 underline decoration-dotted dark:text-brand-300">
            {meta.title}
          </Link>
        )}
        {!meta && lines[2] && <div className="text-xs text-stone-500">{lines[2]}</div>}
      </div>
    )
  }
  return <p className="whitespace-pre-wrap">{e.text}</p>
}

function NoteInput() {
  const t = vi.notebook
  const [text, setText] = useState('')
  return (
    <form
      className="card mb-3 flex gap-2"
      onSubmit={(ev) => {
        ev.preventDefault()
        void addNote(text).then(() => setText(''))
      }}
    >
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.notePlaceholder} aria-label={t.notePlaceholder} className="min-w-0 flex-1 bg-transparent outline-none" data-testid="note-input" />
      <button type="submit" className="btn-primary px-4 py-2 text-sm" disabled={!text.trim()}>
        {t.add}
      </button>
    </form>
  )
}
