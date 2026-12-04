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
            <div className="text-sm font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">{item.hanViet}</div>
          )}
          <button type="button" className="btn-secondary mt-2" onClick={onSpeak} title={`${vi.common.listen} (Space)`}>
            <Volume2 size={18} aria-hidden /> {vi.common.listen}
          </button>
        </div>
      )}
      <p className={`text-lg ${item.zh ? 'mt-4 text-center font-semibold' : ''}`}>{item.vi}</p>
      {item.note && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{item.note}</p>}
      <div className="mt-4 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
