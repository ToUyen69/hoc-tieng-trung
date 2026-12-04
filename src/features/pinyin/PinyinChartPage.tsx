import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import { loadSyllables, playSound } from '../../lib/audio'
import { toMarked } from '../../lib/pinyin'
import { useLoad } from '../../data/load'
import { vi } from '../../i18n/vi'
import { PageHeader } from '../common/PageHeader'
import { availableTones, displaySyllable, FINAL_GROUPS, INITIALS, spell, type FinalGroup } from './pinyinTable'

export function PinyinChartPage() {
  const t = vi.pinyinChart
  const data = useLoad(loadSyllables, [])
  const [group, setGroup] = useState<FinalGroup>('a')
  const [picked, setPicked] = useState<string | null>(null)

  if (data.status === 'loading') return <p className="text-stone-500">{vi.common.loading}</p>
  if (data.status === 'error') return <p className="text-red-600">{vi.words.loadFailed}</p>
  const map = data.data
  const finals = FINAL_GROUPS[group]
  const pickedTones = picked ? availableTones(picked, map) : []

  const pick = (base: string) => {
    setPicked(base)
    const tones = availableTones(base, map)
    if (tones.length) void playSound(`${base}${tones[0]}`)
  }

  return (
    <>
      <PageHeader title={t.title}>{t.intro}</PageHeader>

      <div className="card sticky top-2 z-10 mb-4 flex min-h-20 flex-wrap items-center gap-3" aria-live="polite">
        {picked ? (
          <>
            <span className="font-display min-w-16 text-3xl font-bold text-brand-700 dark:text-brand-300">{displaySyllable(picked)}</span>
            {[1, 2, 3, 4].map((tone) => {
              const key = `${picked}${tone}`
              const ok = pickedTones.includes(tone)
              return (
                <button
                  key={tone}
                  type="button"
                  disabled={!ok}
                  onClick={() => void playSound(key)}
                  className="flex flex-col items-center rounded-2xl border-2 border-brand-100 px-3 py-1.5 hover:border-brand-300 disabled:opacity-30 dark:border-stone-700"
                  data-testid={`tone-${tone}`}
                >
                  <span className="flex items-center gap-1 text-lg font-semibold">
                    {toMarked(key)} <Volume2 size={12} className="text-brand-300" aria-hidden />
                  </span>
                  <span className="font-han text-xs text-stone-500">{ok ? map[key] : t.none}</span>
                </button>
              )
            })}
          </>
        ) : (
          <span className="text-stone-500">{t.pick}</span>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-2" role="tablist">
        {(Object.keys(FINAL_GROUPS) as FinalGroup[]).map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={g === group}
            onClick={() => setGroup(g)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${g === group ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200'}`}
          >
            {t.groups[g]}
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto p-2 sm:p-3">
        <table className="border-separate border-spacing-1 text-sm" data-testid="pinyin-table">
          <thead>
            <tr>
              <th className="sticky left-0 bg-[var(--color-paper)] dark:bg-[#1e141b]" />
              {finals.map((f) => (
                <th key={f} className="px-1 font-semibold text-lilac-700 dark:text-lilac-200">
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {INITIALS.map((ini) => (
              <tr key={ini || '0'}>
                <th className="sticky left-0 bg-[var(--color-paper)] px-1 text-left font-semibold text-brand-700 dark:bg-[#1e141b] dark:text-brand-300">{ini || '∅'}</th>
                {finals.map((f) => {
                  const base = spell(ini, f, group)
                  const ok = base && availableTones(base, map).length > 0
                  return (
                    <td key={f}>
                      {ok ? (
                        <button
                          type="button"
                          onClick={() => pick(base)}
                          className={`w-full min-w-11 rounded-lg px-1.5 py-1 text-center transition ${picked === base ? 'bg-brand-500 font-semibold text-white' : 'bg-brand-50 hover:bg-brand-100 dark:bg-stone-800 dark:hover:bg-stone-700'}`}
                        >
                          {displaySyllable(base)}
                        </button>
                      ) : null}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
