import type { StrokeItem } from '../../content/types'
import { ReportButton } from '../common/ReportButton'
import { StrokeBox } from '../common/StrokeBox'

export function StrokeView({ item, contentId }: { item: StrokeItem; contentId: string }) {
  return (
    <div className="card">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <StrokeBox char={item.char} practice={item.practice} />
        <div className="flex-1 space-y-2">
          {item.pinyin && <div className="text-lg font-semibold text-brand-700 dark:text-brand-300">{item.pinyin}</div>}
          <p className="text-lg">{item.vi}</p>
          {item.note && <p className="rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-stone-800 dark:text-brand-100">💡 {item.note}</p>}
        </div>
      </div>
      <div className="mt-4 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
