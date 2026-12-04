import { vi } from '../../i18n/vi'
import { useHabitStats } from '../../lib/stats'
import { PageHeader } from '../common/PageHeader'

export function ProgressPage() {
  const s = useHabitStats()
  const tiles = [
    [vi.progress.totalMinutes, vi.common.minutes(Math.round(s?.totalMinutes ?? 0))],
    [vi.progress.sessions, String(s?.sessionCount ?? 0)],
    [vi.progress.longestStreak, vi.common.days(s?.streak.longest ?? 0)],
    [vi.progress.xp, `${s?.totalXp ?? 0} XP`],
  ]
  return (
    <>
      <PageHeader title={vi.progress.title} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card">
            <div className="text-sm text-stone-500">{label}</div>
            <div className="mt-1 text-2xl font-bold">{value}</div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-stone-500">{vi.progress.more}</p>
    </>
  )
}
