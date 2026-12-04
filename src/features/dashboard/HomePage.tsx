import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Flame, RefreshCw, Target, TriangleAlert } from 'lucide-react'
import { db, getMeta } from '../../db/db'
import { lessonPath } from '../../db/progress'
import { FIRST_LESSON_ID } from '../../content'
import { vi } from '../../i18n/vi'
import { useHabitStats } from '../../lib/stats'
import { useSettings } from '../../lib/settings'
import { DAY, formatDateTimeVi } from '../../lib/date'
import { downloadBackup } from '../../lib/backupActions'
import { InstallButton } from '../install/InstallButton'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { useUi } from '../../store/ui'

export function HomePage() {
  const navigate = useNavigate()
  const position = useLiveQuery(() => db.position.get('current'), [])
  const dueCount = useLiveQuery(() => db.srsCards.where('due').belowOrEqual(Date.now()).count(), []) ?? 0
  const stats = useHabitStats()
  const settings = useSettings()

  const target = position ? lessonPath(position.lessonId, position.stepIndex, position.itemIndex) : lessonPath(FIRST_LESSON_ID)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || anyModalOpen() || isTypingTarget(e.target)) return
      const el = e.target as HTMLElement
      if (el.closest('button, a')) return // phím Enter trên nút/đường dẫn đang chọn thì để nút xử lý
      e.preventDefault()
      navigate(target)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, target])

  const todayMin = Math.floor(stats?.todayMinutes ?? 0)
  const goal = settings.dailyMinutes
  const goalPct = Math.min(100, Math.round((todayMin / goal) * 100))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{vi.home.greeting(new Date().getHours())}</h1>
          <p className="mt-1 text-stone-600 dark:text-stone-400">{vi.app.tagline}</p>
        </div>
        <InstallButton />
      </div>

      <BackupReminder />

      <div className="grid gap-4 lg:grid-cols-3">
        <Link
          to={target}
          data-testid="continue-card"
          className="group card relative overflow-hidden border-brand-200 bg-gradient-to-br from-brand-700 to-brand-800 text-white lg:col-span-2 dark:border-brand-800 dark:from-brand-800 dark:to-stone-900"
        >
          <div className="text-sm font-medium text-brand-100">{position ? vi.home.continueTitle : vi.home.startTitle}</div>
          <div className="mt-2 text-xl font-bold sm:text-2xl">
            {position
              ? vi.home.continueLine(position.lessonTitle, position.stepIndex + 1, position.stepCount, position.stepTitle)
              : vi.home.startLine}
          </div>
          {position && position.itemCount > 0 && (
            <div className="mt-1 text-brand-100">{vi.home.continueItem(position.itemIndex + 1, position.itemCount)}</div>
          )}
          <div className="mt-6 flex items-center justify-between text-sm text-brand-100">
            <span className="hidden sm:inline">
              <span className="kbd border-white/30 bg-white/10 text-white">Enter</span> {vi.home.continueHintKey}
            </span>
            <ArrowRight className="ml-auto transition-transform group-hover:translate-x-1" aria-hidden />
          </div>
          <span className="font-han pointer-events-none absolute -right-4 -top-6 select-none text-[120px] leading-none text-white/10" aria-hidden>
            学
          </span>
        </Link>

        <Link to="/on-tap" className="card hover:border-brand-200">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <RefreshCw size={16} aria-hidden /> {vi.home.reviewTitle}
          </div>
          <div className="mt-2 text-2xl font-bold">{vi.home.reviewCount(dueCount)}</div>
          <div className="mt-2 text-xs text-stone-500">{vi.home.reviewNote}</div>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <Flame size={16} className="text-orange-500" aria-hidden /> {vi.home.streakTitle}
          </div>
          <div className="mt-2 text-2xl font-bold" data-testid="streak">
            {vi.home.streakValue(stats?.streak.current ?? 0)}
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <Target size={16} className="text-emerald-600" aria-hidden /> {vi.home.goalTitle}
          </div>
          <div className="mt-2 text-2xl font-bold">{vi.home.goalValue(todayMin, goal)}</div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          {goalPct >= 100 && <div className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">{vi.home.goalDone}</div>}
        </div>
      </div>

      {position && <p className="text-xs text-stone-400">{vi.home.lastUpdated(formatDateTimeVi(position.updatedAt))}</p>}
    </div>
  )
}

function BackupReminder() {
  const toast = useUi((s) => s.toast)
  const show = useLiveQuery(async () => {
    const hasProgress = (await db.lessonProgress.count()) > 0
    if (!hasProgress) return false
    const last = (await getMeta<number>('lastBackupAt')) ?? (await getMeta<number>('firstUseAt'))
    return last != null && Date.now() - last > 7 * DAY
  }, [])
  if (!show) return null
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
      <TriangleAlert size={20} aria-hidden />
      <span className="flex-1 text-sm font-medium">{vi.home.backupReminder}</span>
      <button
        type="button"
        className="btn-secondary"
        onClick={async () => {
          await downloadBackup()
          toast(vi.settings.backupDone, 'success')
        }}
      >
        {vi.home.backupNow}
      </button>
    </div>
  )
}
