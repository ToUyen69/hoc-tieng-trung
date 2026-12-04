import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Flame, RefreshCw, Target, TriangleAlert } from 'lucide-react'
import { db, getMeta } from '../../db/db'
import { lessonPath } from '../../db/progress'
import { FIRST_LESSON_ID, getLessonMeta } from '../../content'
import { vi } from '../../i18n/vi'
import { useHabitStats } from '../../lib/stats'
import { useSrsCounts } from '../../lib/srsActions'
import { useSettings } from '../../lib/settings'
import { DAY, formatDateTimeVi } from '../../lib/date'
import { downloadBackup } from '../../lib/backupActions'
import { InstallButton } from '../install/InstallButton'
import { MochiSays } from '../common/Mochi'
import { anyModalOpen, isTypingTarget } from '../layout/useGlobalShortcuts'
import { useUi } from '../../store/ui'
import { earnedBadges, useBadgeContext } from '../../lib/badges'

export function HomePage() {
  const navigate = useNavigate()
  const savedPosition = useLiveQuery(() => db.position.get('current'), [])
  // Bài đã bị xóa/đổi tên (vd bài mẫu cũ) thì quay về bài đầu tiên
  const position = savedPosition && getLessonMeta(savedPosition.lessonId) ? savedPosition : undefined
  const srs = useSrsCounts()
  const dueCount = srs?.due ?? 0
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
          <div className="mt-3">
            <MochiSays mood={stats?.streak.studiedToday ? 'cheer' : 'happy'}>{vi.home.mochi(stats?.streak.current ?? 0, !!position)}</MochiSays>
          </div>
        </div>
        <InstallButton />
      </div>

      <BackupReminder />

      <div className="grid gap-4 lg:grid-cols-3">
        <Link
          to={target}
          data-testid="continue-card"
          className="group card relative overflow-hidden border-transparent bg-gradient-to-br from-brand-500 via-brand-500 to-lilac-500 text-white transition-transform hover:-translate-y-0.5 lg:col-span-2 dark:from-brand-700 dark:to-lilac-700"
        >
          <div className="text-sm font-semibold text-white/90">{position ? vi.home.continueTitle : vi.home.startTitle}</div>
          <div className="mt-2 text-xl font-bold sm:text-2xl">
            {position
              ? vi.home.continueLine(position.lessonTitle, position.stepIndex + 1, position.stepCount, position.stepTitle)
              : vi.home.startLine}
          </div>
          {position && position.itemCount > 0 && (
            <div className="mt-1 font-medium text-white/90">{vi.home.continueItem(position.itemIndex + 1, position.itemCount)}</div>
          )}
          <div className="mt-6 flex items-center justify-between text-sm text-white/90">
            <span className="hidden sm:inline">
              <span className="kbd border-white/30 bg-white/10 text-white">Enter</span> {vi.home.continueHintKey}
            </span>
            <ArrowRight className="ml-auto transition-transform group-hover:translate-x-1" aria-hidden />
          </div>
          <span className="font-han pointer-events-none absolute -right-3 -top-5 select-none text-[120px] leading-none text-white/15" aria-hidden>
            学
          </span>
          <span className="pointer-events-none absolute bottom-3 right-14 select-none text-2xl opacity-80" aria-hidden>
            ✿
          </span>
        </Link>

        <Link to="/on-tap" className="card transition-transform hover:-translate-y-0.5 hover:border-brand-200">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <RefreshCw size={16} aria-hidden /> {vi.home.reviewTitle}
          </div>
          <div className="mt-2 text-2xl font-bold" data-testid="home-due">
            {vi.home.reviewCount(dueCount)}
          </div>
          <div className="mt-2 text-xs text-stone-500">{vi.home.reviewNote(Math.min(srs?.fresh ?? 0, settings.newWordsPerDay))}</div>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <Flame size={16} className="text-brand-500" aria-hidden /> {vi.home.streakTitle}
          </div>
          <div className="mt-2 text-2xl font-bold" data-testid="streak">
            {vi.home.streakValue(stats?.streak.current ?? 0)}
          </div>
          {stats && (
            <Link to="/tien-do" className="mt-2 block text-xs text-stone-500 hover:underline">
              {stats.streak.freezePending ? vi.progress.freezePending : stats.streak.freezeAvailable ? vi.progress.freezeAvailable : vi.progress.freezeUsed}
            </Link>
          )}
          <HomeBadges />
        </div>
        <div className="card">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
            <Target size={16} className="text-lilac-500" aria-hidden /> {vi.home.goalTitle}
          </div>
          <div className="mt-2 text-2xl font-bold">{vi.home.goalValue(todayMin, goal)}</div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-brand-100 dark:bg-stone-700" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-lilac-400 transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          {goalPct >= 100 && <div className="mt-2 text-sm font-medium text-brand-700 dark:text-brand-300">{vi.home.goalDone}</div>}
        </div>
      </div>

      {position && <p className="text-xs text-stone-400">{vi.home.lastUpdated(formatDateTimeVi(position.updatedAt))}</p>}
    </div>
  )
}

function HomeBadges() {
  const ctx = useBadgeContext()
  if (!ctx) return null
  const earned = earnedBadges(ctx)
  if (!earned.length) return null
  return (
    <Link to="/tien-do" className="mt-2 flex flex-wrap items-center gap-1 text-lg" title={vi.progress.badgesTitle} data-testid="home-badges">
      {earned.map((b) => (
        <span key={b.id} title={b.title}>
          {b.icon}
        </span>
      ))}
    </Link>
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
