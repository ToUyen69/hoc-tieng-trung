import type { SpeakItem } from '../../content/types'
import { useSettings } from '../../lib/settings'
import { vi } from '../../i18n/vi'
import { ReportButton } from '../common/ReportButton'
import { SpeakPanel } from '../common/SpeakPanel'

export function SpeakView({ item, contentId }: { item: SpeakItem; contentId: string }) {
  const { showPinyin } = useSettings()
  return (
    <div className="card">
      <div className="flex flex-col items-center gap-1 text-center">
        {(showPinyin || !item.zh) && <div className="text-2xl font-semibold text-brand-700 dark:text-brand-300">{item.pinyin}</div>}
        {item.zh && <div className="font-han text-5xl">{item.zh}</div>}
        {item.vi && <div className="mt-1 text-stone-600 dark:text-stone-400">{item.vi}</div>}
      </div>
      {item.tip && <p className="mx-auto mt-3 max-w-md rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-stone-800 dark:text-brand-100">💡 {item.tip}</p>}
      <div className="mt-5">
        <SpeakPanel key={item.id} audio={item.audio} pinyin={item.pinyin} tones={item.tones} />
      </div>
      <p className="mt-3 text-center text-xs text-stone-400">{vi.lesson.speak.optional}</p>
      <div className="mt-2 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}
