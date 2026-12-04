import { Volume2 } from 'lucide-react'
import type { InfoItem } from '../../content/types'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { ReportButton } from '../common/ReportButton'

export function InfoView({ item, onSpeak, contentId }: { item: InfoItem; onSpeak: () => void; contentId: string }) {
  const { showPinyin, showHanViet } = useSettings()
  return (
    <div className="card">
      {item.zh && (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          {showPinyin && item.pinyin && <div className="text-lg text-stone-500">{item.pinyin}</div>}
          <div className="font-han text-5xl font-medium leading-tight sm:text-6xl">{item.zh}</div>
          {showHanViet && item.hanViet && (
            <div className="rounded-full bg-lilac-100 px-3 py-0.5 text-sm font-semibold uppercase tracking-wide text-lilac-700 dark:bg-lilac-700/30 dark:text-lilac-200">{item.hanViet}</div>
          )}
          <button type="button" className="btn-secondary mt-2" onClick={onSpeak} title={`${vi.common.listen} (Space)`}>
            <Volume2 size={18} aria-hidden /> {vi.common.listen}
          </button>
        </div>
      )}
      <p className={`text-lg ${item.zh ? 'mt-4 text-center font-semibold' : ''}`}>{item.vi}</p>
      {item.note && <p className="mt-4 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-stone-800 dark:text-brand-100">{item.note}</p>}
      <div className="mt-4 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
