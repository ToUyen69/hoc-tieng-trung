import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { InfoItem, SoundChip } from '../../content/types'
import { useSettings } from '../../lib/settings'
import { playSound } from '../../lib/audio'
import { vi } from '../../i18n/vi'
import { ReportButton } from '../common/ReportButton'

const hasHan = (s: string) => /[⺀-鿿]/.test(s)

export function InfoView({ item, onSpeak, contentId }: { item: InfoItem; onSpeak: () => void; contentId: string }) {
  const { showPinyin, showHanViet } = useSettings()
  return (
    <div className="card">
      {item.title && <h2 className="font-display mb-3 text-xl font-bold text-brand-700 dark:text-brand-300">{item.title}</h2>}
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
      {item.bullets && (
        <ul className="mt-3 space-y-1.5">
          {item.bullets.map((b) => (
            <li key={b} className="flex gap-2">
              <span className="text-brand-400" aria-hidden>
                ✿
              </span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      {item.chips && <SoundChips chips={item.chips} />}
      {item.table && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-brand-100 text-left dark:border-stone-700">
                {item.table.head.map((h) => (
                  <th key={h} className="px-2 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.table.rows.map((r, i) => (
                <tr key={i} className="border-b border-brand-50 last:border-0 dark:border-stone-800">
                  {r.map((c, j) => (
                    <td key={j} className={`px-2 py-2 ${hasHan(c) ? 'font-han text-lg' : ''}`}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {item.note && <p className="mt-4 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900 dark:bg-stone-800 dark:text-brand-100">💡 {item.note}</p>}
      <div className="mt-4 text-right">
        <ReportButton contentId={contentId} />
      </div>
    </div>
  )
}

export function SoundChips({ chips }: { chips: SoundChip[] }) {
  const [active, setActive] = useState<number | null>(null)
  return (
    <div className="mt-4 flex flex-wrap gap-2" data-testid="sound-chips">
      {chips.map((c, i) => (
        <button
          key={`${c.label}-${i}`}
          type="button"
          onClick={() => {
            setActive(i)
            void playSound(c.audio)
          }}
          className={`flex min-w-16 flex-col items-center rounded-2xl border-2 px-3 py-2 transition active:scale-95 ${
            active === i
              ? 'border-brand-400 bg-brand-50 dark:bg-stone-800'
              : 'border-brand-100 bg-white hover:border-brand-300 dark:border-stone-700 dark:bg-stone-900'
          }`}
        >
          <span className={`flex items-center gap-1 font-semibold ${hasHan(c.label) ? 'font-han text-2xl' : 'text-lg'}`}>
            {c.label}
            <Volume2 size={13} className="text-brand-300" aria-hidden />
          </span>
          {c.sub && <span className="text-xs text-stone-500">{c.sub}</span>}
        </button>
      ))}
    </div>
  )
}
