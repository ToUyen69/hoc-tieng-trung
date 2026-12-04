import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, RefreshCw } from 'lucide-react'
import { db } from '../../db/db'
import { toggleSavedWord } from '../../db/notebook'
import { removeWordCards } from '../../db/srs'
import { addWordsToSrs } from '../../lib/srsActions'
import { formatDateTimeVi } from '../../lib/date'
import { isNew, wordMemory } from '../../lib/srs'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'

/** Nút "Lưu vào sổ" và "Thêm vào ôn tập" cho một từ */
export function WordActions({ wordId, text, compact = false }: { wordId: string; text: string; compact?: boolean }) {
  const t = vi.review
  const saved = useLiveQuery(async () => (await db.notebook.where('refId').equals(wordId).filter((n) => n.kind === 'word').count()) > 0, [wordId])
  const cards = useLiveQuery(() => db.srsCards.where('itemId').equals(wordId).toArray(), [wordId])
  const toast = useUi((s) => s.toast)
  const size = compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'
  const mem = wordMemory(cards)
  const next = cards?.filter((c) => !isNew(c)).sort((a, b) => a.due - b.due)[0]

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        className={`btn ${size} ${saved ? 'btn-primary' : 'btn-secondary'}`}
        aria-pressed={!!saved}
        data-testid="save-word"
        onClick={async () => toast((await toggleSavedWord(wordId, text)) ? vi.notebook.savedToast : vi.notebook.removedToast, 'success')}
      >
        <Heart size={14} aria-hidden fill={saved ? 'currentColor' : 'none'} /> {saved ? vi.notebook.saved : vi.notebook.save}
      </button>
      {cards && cards.length === 0 ? (
        <button type="button" className={`btn-secondary ${size}`} data-testid="add-srs" onClick={async () => toast(t.added(await addWordsToSrs([wordId])), 'success')}>
          <RefreshCw size={14} aria-hidden /> {t.addToSrs}
        </button>
      ) : (
        cards && (
          <span className="flex items-center gap-2 text-xs text-stone-500" data-testid="srs-status">
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{t.memory[mem]}</span>
            {next && !compact && t.nextDue(formatDateTimeVi(next.due))}
            {!compact && (
              <button type="button" className="underline decoration-dotted" onClick={() => void removeWordCards(wordId)}>
                {t.removeFromSrs}
              </button>
            )}
          </span>
        )
      )}
    </div>
  )
}
