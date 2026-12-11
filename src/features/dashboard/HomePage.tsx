import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Flame, RefreshCw, Sparkles, TriangleAlert, Volume2 } from 'lucide-react'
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
import { Mochi, MochiSays } from '../common/Mochi'
import { loadAllWords, useLoad } from '../../data/load'
import { playSound } from '../../lib/audio'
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

  const lessonPct = position && position.stepCount ? Math.round((position.stepIndex / position.stepCount) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium capitalize text-stone-500">{todayLabel()}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{vi.home.greeting(new Date().getHours())}</h1>
        </div>
        <InstallButton />
      </div>

      <BackupReminder />

      <div className="grid gap-5 lg:grid-cols-3">
        <Link
          to={target}
          data-testid="continue-card"
          className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-400 via-brand-500 to-lilac-500 p-6 text-white shadow-[0_24px_48px_-20px_rgba(219,47,120,0.7)] transition-transform duration-200 hover:-translate-y-1 sm:p-7 lg:col-span-2 dark:from-brand-600 dark:via-brand-700 dark:to-lilac-700"
        >
          <span className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/15 blur-2xl" aria-hidden />
          <span className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-peach-400/30 blur-3xl" aria-hidden />
          <div className="relative flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                <Sparkles size={13} aria-hidden /> {position ? vi.home.continueTitle : vi.home.startTitle}
              </span>
              <div className="mt-3 text-xl font-bold leading-snug sm:text-2xl">
                {position
                  ? vi.home.continueLine(position.lessonTitle, position.stepIndex + 1, position.stepCount, position.stepTitle)
                  : vi.home.startLine}
              </div>
              {position && position.itemCount > 0 && <div className="mt-1 font-medium text-white/90">{vi.home.continueItem(position.itemIndex + 1, position.itemCount)}</div>}
              {position && (
                <div className="mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-white/25">
                  <div className="h-full rounded-full bg-white transition-all" style={{ width: `${Math.max(4, lessonPct)}%` }} />
                </div>
              )}
            </div>
            <Mochi size={104} mood="cheer" className="animate-float hidden shrink-0 drop-shadow-lg sm:block" />
          </div>
          <div className="relative mt-6 flex items-center justify-between text-sm text-white/90">
            <span className="hidden sm:inline">
              <span className="kbd border-white/30 bg-white/15 text-white">Enter</span> {vi.home.continueHintKey}
            </span>
            <span className="ml-auto grid h-10 w-10 place-items-center rounded-full bg-white text-brand-600 shadow-md transition-transform group-hover:translate-x-1">
              <ArrowRight size={20} aria-hidden />
            </span>
          </div>
        </Link>

        <Link to="/on-tap" className="card card-hover relative flex flex-col overflow-hidden">
          <span className="font-han pointer-events-none absolute -right-3 -top-5 select-none text-[110px] leading-none text-lilac-100/80 dark:text-white/5" aria-hidden>
            复
          </span>
          <div className="relative flex items-center gap-2 text-sm font-semibold text-stone-500">
            <span className="icon-chip h-9 w-9 bg-lilac-100 text-lilac-600 dark:bg-lilac-800/40 dark:text-lilac-200">
              <RefreshCw size={17} aria-hidden />
            </span>
            {vi.home.reviewTitle}
          </div>
          <div className="relative mt-4 text-2xl font-bold" data-testid="home-due">
            {vi.home.reviewCount(dueCount)}
          </div>
          <div className="relative mt-auto pt-3 text-xs text-stone-500">{vi.home.reviewNote(Math.min(srs?.fresh ?? 0, settings.newWordsPerDay))}</div>
        </Link>
      </div>

      <MochiSays mood={stats?.streak.studiedToday ? 'cheer' : 'happy'} size={64}>
        {vi.home.mochi(stats?.streak.current ?? 0, !!position)}
      </MochiSays>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-500">
            <span className="icon-chip h-9 w-9 bg-peach-100 text-peach-500 dark:bg-peach-700/30 dark:text-peach-200">
              <Flame size={17} aria-hidden />
            </span>
            {vi.home.streakTitle}
          </div>
          <div className="mt-3 text-3xl font-bold" data-testid="streak">
            {vi.home.streakValue(stats?.streak.current ?? 0)}
          </div>
          {stats && (
            <Link to="/tien-do" className="mt-1 block text-xs text-stone-500 hover:text-brand-600 hover:underline">
              {stats.streak.freezePending ? vi.progress.freezePending : stats.streak.freezeAvailable ? vi.progress.freezeAvailable : vi.progress.freezeUsed}
            </Link>
          )}
          <HomeBadges />
        </div>

        <div className="card flex items-center gap-4">
          <GoalRing pct={goalPct} />
          <div>
            <div className="text-sm font-semibold text-stone-500">{vi.home.goalTitle}</div>
            <div className="mt-1 text-2xl font-bold">{vi.home.goalValue(todayMin, goal)}</div>
            {goalPct >= 100 && <div className="mt-1 text-sm font-medium text-mint-700 dark:text-mint-200">{vi.home.goalDone}</div>}
          </div>
        </div>

        <WordOfDay />
      </div>

      <QuickActions />

      {position && <p className="text-xs text-stone-400">{vi.home.lastUpdated(formatDateTimeVi(position.updatedAt))}</p>}
    </div>
  )
}

const todayLabel = () => new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })

/** Vòng tròn tiến độ mục tiêu phút */
function GoalRing({ pct }: { pct: number }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-20 w-20 shrink-0" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={vi.home.goalTitle}>
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="goal-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5fd0a3" />
            <stop offset="100%" stopColor="#4b9be6" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" className="stroke-mint-100 dark:stroke-white/10" />
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" stroke="url(#goal-grad)" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="transition-all duration-700" />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-bold">{pct}%</span>
    </div>
  )
}

/** Từ của ngày: chọn cố định theo ngày trong các từ đến cấp mục tiêu */
function WordOfDay() {
  const settings = useSettings()
  const level = settings.targetLevel
  const data = useLoad(async () => (await loadAllWords()).filter((w) => w.level <= level), [level])
  if (data.status !== 'ok' || data.data.length === 0) return <div className="card min-h-36" aria-hidden />
  const words = data.data
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY)
  const w = words[(day * 7919) % words.length]
  return (
    <div className="card relative overflow-hidden">
      <div className="flex items-center gap-2 text-sm font-semibold text-stone-500">
        <span className="icon-chip h-9 w-9 bg-sky-100 text-sky-500 dark:bg-sky-700/30 dark:text-sky-200">
          <Sparkles size={17} aria-hidden />
        </span>
        {vi.home.wordOfDay}
        <button type="button" className="ml-auto grid h-8 w-8 place-items-center rounded-full text-stone-500 hover:bg-sky-50 hover:text-sky-500 dark:hover:bg-white/5" onClick={() => void playSound(w.hanzi)} aria-label={vi.common.listen}>
          <Volume2 size={17} aria-hidden />
        </button>
      </div>
      <Link to={`/tu/${w.id}`} className="mt-2 flex items-end gap-3 hover:opacity-90" data-testid="word-of-day">
        <span className="font-han text-5xl leading-none text-ink dark:text-white">{w.hanzi}</span>
        <span className="pb-1">
          <span className="block text-sm font-semibold text-brand-600 dark:text-brand-300">{w.pinyin}</span>
          <span className="block text-xs uppercase tracking-wide text-stone-400">{w.hanViet.join(' ')}</span>
        </span>
      </Link>
      <p className="mt-2 line-clamp-2 text-sm text-stone-600 dark:text-stone-300">{w.meaningVi}</p>
    </div>
  )
}

const QUICK = [
  { to: '/luyen/viet', label: 'Luyện viết', sub: 'Tập viết chữ Hán', han: '写', tone: 'from-lilac-100 to-brand-50 text-lilac-700 dark:from-lilac-800/30 dark:to-transparent dark:text-lilac-200' },
  { to: '/truyen', label: vi.nav.stories, sub: 'Truyện ngắn', han: '读', tone: 'from-mint-100 to-sky-50 text-mint-700 dark:from-mint-700/25 dark:to-transparent dark:text-mint-200' },
  { to: '/thi-thu', label: vi.nav.mockTest, sub: 'Đề mô phỏng', han: '考', tone: 'from-peach-100 to-butter-50 text-peach-700 dark:from-peach-700/25 dark:to-transparent dark:text-peach-200' },
  { to: '/tu-vung', label: vi.nav.words, sub: '1000 từ', han: '词', tone: 'from-sky-100 to-lilac-50 text-sky-700 dark:from-sky-700/25 dark:to-transparent dark:text-sky-200' },
]

function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {QUICK.map((q) => (
        <Link key={q.to} to={q.to} className={`card card-hover relative overflow-hidden bg-gradient-to-br p-4 ${q.tone}`}>
          <span className="font-han pointer-events-none absolute -bottom-4 -right-1 select-none text-7xl leading-none opacity-20" aria-hidden>
            {q.han}
          </span>
          <div className="relative font-display text-base font-bold">{q.label}</div>
          <div className="relative mt-0.5 text-xs font-medium opacity-80">{q.sub}</div>
        </Link>
      ))}
    </div>
  )
}

function HomeBadges() {
  const ctx = useBadgeContext()
  if (!ctx) return null
  const earned = earnedBadges(ctx)
  if (!earned.length) return null
  return (
    <Link to="/tien-do" className="mt-3 flex flex-wrap items-center gap-1 text-lg" title={vi.progress.badgesTitle} data-testid="home-badges">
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
    <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-butter-100 p-4 text-butter-700 ring-1 ring-butter-200 dark:bg-butter-700/20 dark:text-butter-200 dark:ring-white/5">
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
