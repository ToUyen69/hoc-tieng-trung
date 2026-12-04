import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Search, Sparkles, Volume2 } from 'lucide-react'
import { Modal } from '../common/Modal'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'
import { LEVELS, loadAllWords, loadGrammar, useLoad } from '../../data/load'
import { listLessons } from '../../content'
import { lessonPath } from '../../db/progress'
import { matchText, searchWords } from '../../lib/search'
import { playSound } from '../../lib/audio'
import { useSettings } from '../../lib/settings'
import { SaveWordButton } from '../common/HanziText'

interface Hit {
  key: string
  to: string
  group: 'words' | 'grammar' | 'lessons'
  title: string
  sub: string
  hanzi?: string
  wordId?: string
}

async function loadIndex() {
  const [words, grammar] = await Promise.all([
    loadAllWords(),
    Promise.all(LEVELS.map((l) => loadGrammar(l).catch(() => []))).then((g) => g.flat()),
  ])
  return { words, grammar }
}

/** Ô tra cứu nhanh Ctrl+K: từ vựng (chữ, pinyin, xue2, nghĩa, Hán Việt), ngữ pháp, bài học */
export function SearchModal() {
  const open = useUi((s) => s.searchOpen)
  const setOpen = useUi((s) => s.setSearchOpen)
  return (
    <Modal open={open} title={vi.search.title} onClose={() => setOpen(false)}>
      {open && <SearchBody onClose={() => setOpen(false)} />}
    </Modal>
  )
}

function SearchBody({ onClose }: { onClose: () => void }) {
  const t = vi.search
  const navigate = useNavigate()
  const { showHanViet } = useSettings()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const data = useLoad(loadIndex, [])
  const listRef = useRef<HTMLUListElement>(null)

  const { hits, more } = useMemo(() => {
    const out: Hit[] = []
    if (!q.trim() || data.status !== 'ok') return { hits: out, more: 0 }
    const ws = searchWords(data.data.words, q)
    for (const w of ws.slice(0, 8))
      out.push({
        key: w.id,
        to: `/tu/${w.id}`,
        group: 'words',
        hanzi: w.hanzi,
        wordId: w.id,
        title: `${w.pinyin}${showHanViet ? ' · ' + w.hanViet.join(' ').toUpperCase() : ''}`,
        sub: `${w.meaningVi} · HSK ${w.level}`,
      })
    for (const g of data.data.grammar.filter((g) => matchText(`${g.title} ${g.summary} ${g.official.item}`, q)).slice(0, 4))
      out.push({ key: g.id, to: `/ngu-phap/${g.id}`, group: 'grammar', title: g.title, sub: g.summary })
    for (const l of listLessons().filter((l) => matchText(`${l.title} ${l.desc ?? ''}`, q)).slice(0, 4))
      out.push({ key: l.id, to: lessonPath(l.id), group: 'lessons', title: l.title, sub: l.desc ?? '' })
    return { hits: out, more: Math.max(0, ws.length - 8) }
  }, [q, data, showHanViet])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const go = (h: Hit | undefined) => {
    if (!h) return
    onClose()
    navigate(h.to)
  }

  return (
    <div>
      <label className="flex items-center gap-2 rounded-full border-2 border-brand-200 px-4 py-2 focus-within:border-brand-400 dark:border-stone-600">
        <Search size={18} className="text-brand-400" aria-hidden />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setSel((s) => Math.min(hits.length - 1, s + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setSel((s) => Math.max(0, s - 1))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              go(hits[sel])
            }
          }}
          className="w-full bg-transparent outline-none"
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          data-testid="search-input"
        />
      </label>
      <p className="mt-2 text-xs text-stone-400">{t.hint}</p>

      {data.status === 'loading' && q && <p className="mt-3 text-sm text-stone-500">{t.loading}</p>}
      {data.status === 'ok' && q.trim() && hits.length === 0 && <p className="mt-3 text-sm text-stone-500">{t.empty}</p>}

      <ul ref={listRef} className="mt-3 max-h-[55vh] space-y-1 overflow-y-auto" data-testid="search-results">
        {hits.map((h, i) => (
          <li key={h.key} data-idx={i}>
            {(i === 0 || hits[i - 1].group !== h.group) && <div className="mt-2 mb-1 px-2 text-xs font-bold tracking-wide text-brand-500 uppercase">{t[h.group]}</div>}
            <div
              className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${i === sel ? 'bg-brand-50 dark:bg-stone-800' : ''}`}
              onMouseEnter={() => setSel(i)}
            >
              <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => go(h)} data-testid={`search-hit-${h.key}`}>
                {h.hanzi ? (
                  <span className="font-han min-w-12 shrink-0 whitespace-nowrap text-2xl">{h.hanzi}</span>
                ) : h.group === 'grammar' ? (
                  <Sparkles size={18} className="shrink-0 text-lilac-500" aria-hidden />
                ) : (
                  <BookOpen size={18} className="shrink-0 text-brand-500" aria-hidden />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{h.title}</span>
                  <span className="block truncate text-xs text-stone-500">{h.sub}</span>
                </span>
              </button>
              {h.hanzi && (
                <>
                  <button type="button" className="btn-ghost p-1.5" onClick={() => void playSound(h.hanzi)} aria-label={`${vi.common.listen}: ${h.hanzi}`}>
                    <Volume2 size={16} />
                  </button>
                  <SaveWordButton wordId={h.wordId!} text={`${h.hanzi} · ${h.title.split(' · ')[0]} · ${h.sub.split(' · ')[0]}`} />
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <button type="button" className="btn-ghost mt-2 text-xs" onClick={() => (onClose(), navigate('/tu-vung'))}>
          {t.more(more)}
        </button>
      )}
    </div>
  )
}
