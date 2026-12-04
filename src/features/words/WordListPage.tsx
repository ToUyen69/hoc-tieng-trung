import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { LEVELS, loadWords, useLoad } from '../../data/load'
import type { HskLevel, Word } from '../../data/types'
import { vi } from '../../i18n/vi'
import { useSettings } from '../../lib/settings'
import { PageHeader } from '../common/PageHeader'
import { Mochi } from '../common/Mochi'

type Note = 'all' | 'familiar' | 'trap'

/** Bỏ dấu để lọc "xuexi" khớp "xuéxí", "hoc" khớp "học" */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/ü/g, 'v')
    .toLowerCase()

export function matchWord(w: Word, q: string) {
  if (!q) return true
  const f = fold(q).replace(/\s+/g, '')
  return (
    w.hanzi.includes(q) ||
    fold(w.pinyin).replace(/\s+/g, '').includes(f) ||
    fold(w.meaningVi).replace(/\s+/g, '').includes(f) ||
    fold(w.hanViet.join('')).includes(f)
  )
}

export function WordListPage() {
  const t = vi.words
  const [params, setParams] = useSearchParams()
  const level = (Number(params.get('cap')) || 1) as HskLevel
  const [q, setQ] = useState('')
  const [note, setNote] = useState<Note>('all')
  const words = useLoad(() => loadWords(level), [level])

  const shown = useMemo(
    () =>
      words.status === 'ok' ? words.data.filter((w) => matchWord(w, q.trim()) && (note === 'all' || w.hanVietNote === note)) : [],
    [words, q, note],
  )

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {LEVELS.map((lv) => (
          <button
            key={lv}
            type="button"
            role="tab"
            aria-selected={lv === level}
            onClick={() => setParams({ cap: String(lv) }, { replace: true })}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${lv === level ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200'}`}
          >
            {t.level(lv)}
          </button>
        ))}
      </div>

      <div className="card mb-4 space-y-3">
        <label className="flex items-center gap-2 rounded-full border-2 border-brand-100 px-4 py-2 focus-within:border-brand-400 dark:border-stone-700">
          <Search size={18} className="text-brand-400" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.filter}
            aria-label={t.filter}
            className="w-full bg-transparent outline-none"
            data-testid="word-filter"
          />
        </label>
        <div className="flex flex-wrap gap-2 text-sm">
          {(['all', 'familiar', 'trap'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={note === k}
              onClick={() => setNote(k)}
              className={`rounded-full border-2 px-3 py-1 ${note === k ? 'border-brand-400 bg-brand-50 font-semibold text-brand-700 dark:bg-stone-800 dark:text-brand-200' : 'border-brand-100 text-stone-600 dark:border-stone-700 dark:text-stone-300'}`}
            >
              {k === 'all' ? t.all : k === 'familiar' ? t.onlyFamiliar : t.onlyTrap}
            </button>
          ))}
          {words.status === 'ok' && (
            <span className="ml-auto self-center text-stone-500" data-testid="word-count">
              {t.count(shown.length)}
            </span>
          )}
        </div>
      </div>

      {words.status === 'loading' && <p className="text-stone-500">{vi.common.loading}</p>}
      {words.status === 'error' && <p className="text-red-600">{t.loadFailed}</p>}
      {words.status === 'ok' && shown.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-10 text-stone-500">
          <Mochi mood="think" size={80} />
          {t.empty}
        </div>
      )}
      {words.status === 'ok' && shown.length > 0 && <WordGrid words={shown} />}
    </>
  )
}

function WordGrid({ words }: { words: Word[] }) {
  const s = useSettings()
  return (
    <ul className="grid gap-2 sm:grid-cols-2" data-testid="word-list">
      {words.map((w) => (
        <li key={w.id}>
          <Link
            to={`/tu/${w.id}`}
            className="flex items-center gap-3 rounded-2xl border-2 border-brand-100 bg-white/70 px-4 py-3 transition hover:-translate-y-0.5 hover:border-brand-300 dark:border-stone-800 dark:bg-stone-900/60"
          >
            <span className="font-han min-w-12 text-2xl">{w.hanzi}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm">
                {s.showPinyin && <span className="font-semibold text-brand-700 dark:text-brand-300">{w.pinyin}</span>}
                {s.showHanViet && <span className="ml-2 text-xs text-lilac-700 uppercase dark:text-lilac-200">{w.hanViet.join(' ')}</span>}
              </span>
              <span className="block truncate text-sm text-stone-600 dark:text-stone-400">{w.meaningVi}</span>
            </span>
            {w.hanVietNote === 'trap' && <span title={vi.words.trap}>⚠️</span>}
            {w.hanVietNote === 'familiar' && <span title={vi.words.familiar}>💖</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}
