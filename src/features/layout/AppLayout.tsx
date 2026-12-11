import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Ellipsis, Flame, Info, Keyboard, MonitorDown, Search } from 'lucide-react'
import { NAV_GROUPS, NAV_ITEMS } from './nav'
import { vi } from '../../i18n/vi'
import { useUi } from '../../store/ui'
import { UpdatePrompt } from './UpdatePrompt'
import { ShortcutsModal } from './ShortcutsModal'
import { SearchModal } from './SearchModal'
import { Toasts } from './Toasts'
import { useGlobalShortcuts } from './useGlobalShortcuts'
import { useApplyTheme } from './useApplyTheme'
import { useBadgeWatcher } from '../../lib/badges'
import { useReminder } from '../../lib/reminder'
import { useHabitStats } from '../../lib/stats'
import { useSettings } from '../../lib/settings'
import { Mochi } from '../common/Mochi'

const linkBase = 'group flex items-center gap-3 rounded-2xl px-3 py-1.5 text-sm font-medium transition-all duration-150'
const linkClass = ({ isActive }: { isActive: boolean }) =>
  `${linkBase} ${
    isActive
      ? 'bg-white font-semibold text-brand-700 shadow-[0_4px_14px_-6px_rgba(219,47,120,0.35)] ring-1 ring-brand-100 dark:bg-white/10 dark:text-brand-100 dark:ring-white/10 dark:shadow-none'
      : 'text-stone-600 hover:bg-white/70 hover:text-brand-700 dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-brand-100'
  }`
const iconClass = ({ isActive }: { isActive: boolean }) =>
  `grid h-7 w-7 place-items-center rounded-xl transition-colors ${
    isActive ? 'bg-gradient-to-br from-brand-400 to-lilac-500 text-white' : 'text-stone-500 group-hover:text-brand-600 dark:text-stone-400'
  }`

export function AppLayout() {
  useGlobalShortcuts()
  useApplyTheme()
  useBadgeWatcher()
  useReminder()
  const location = useLocation()
  const inLesson = location.pathname.startsWith('/bai/')

  return (
    <div className="min-h-dvh lg:flex">
      {!inLesson && <Sidebar />}
      <main className={`min-w-0 flex-1 ${inLesson ? '' : 'pb-28 lg:pb-0'}`}>
        <div key={inLesson ? 'lesson' : location.pathname} className={inLesson ? '' : 'animate-rise mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10'}>
          <Outlet />
        </div>
      </main>
      {!inLesson && <BottomNav />}
      <UpdatePrompt />
      <ShortcutsModal />
      <SearchModal />
      <Toasts />
    </div>
  )
}

function Sidebar() {
  const setShortcutsOpen = useUi((s) => s.setShortcutsOpen)
  const setSearchOpen = useUi((s) => s.setSearchOpen)
  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-3 lg:block">
      <div className="flex h-full flex-col overflow-y-auto rounded-[2rem] [scrollbar-width:thin] border border-white/80 bg-white/60 px-3 py-5 ring-1 ring-brand-100/70 backdrop-blur-xl dark:border-white/5 dark:bg-stone-900/60 dark:ring-white/5">
        <Link to="/" className="mb-4 flex items-center gap-3 px-2">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-lilac-100 dark:from-brand-800/40 dark:to-lilac-800/40">
            <Mochi size={36} />
          </span>
          <div>
            <div className="font-display text-[15px] font-bold leading-tight text-gradient">{vi.app.name}</div>
            <div className="text-xs text-stone-500">{vi.app.tagline}</div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="mb-4 flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm text-stone-500 ring-1 ring-brand-100 transition hover:ring-brand-300 dark:bg-white/5 dark:ring-white/10"
        >
          <Search size={16} aria-hidden /> {vi.search.open}
          <span className="kbd ml-auto">Ctrl K</span>
        </button>

        <nav className="flex flex-1 flex-col gap-3" aria-label="Điều hướng chính">
          {NAV_GROUPS.map((g) => (
            <div key={g.key}>
              <div className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-stone-400">{g.label}</div>
              <div className="flex flex-col gap-0.5">
                {NAV_ITEMS.filter((n) => n.group === g.key).map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
                    {(state) => (
                      <>
                        <span className={iconClass(state)}>
                          <Icon size={16} aria-hidden />
                        </span>
                        {label}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <SidebarToday />

        <div className="mt-3 flex flex-col gap-0.5 border-t border-brand-100/70 pt-3 dark:border-white/5">
          <NavLink to="/huong-dan-cai" className={linkClass}>
            {(state) => (
              <>
                <span className={iconClass(state)}>
                  <MonitorDown size={16} aria-hidden />
                </span>
                {vi.nav.installGuide}
              </>
            )}
          </NavLink>
          <NavLink to="/gioi-thieu" className={linkClass}>
            {(state) => (
              <>
                <span className={iconClass(state)}>
                  <Info size={16} aria-hidden />
                </span>
                {vi.nav.about}
              </>
            )}
          </NavLink>
          <button type="button" className={`${linkBase} text-stone-600 hover:bg-white/70 dark:text-stone-300 dark:hover:bg-white/5`} onClick={() => setShortcutsOpen(true)}>
            <span className={iconClass({ isActive: false })}>
              <Keyboard size={16} aria-hidden />
            </span>
            {vi.nav.shortcuts} <span className="kbd ml-auto">?</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

/** Ô nhỏ cuối thanh bên: chuỗi ngày và mục tiêu phút hôm nay */
function SidebarToday() {
  const stats = useHabitStats()
  const settings = useSettings()
  if (!stats) return null
  const min = Math.floor(stats.todayMinutes)
  const pct = Math.min(100, Math.round((min / settings.dailyMinutes) * 100))
  return (
    <Link to="/tien-do" className="mt-4 block rounded-2xl bg-gradient-to-br from-peach-100 via-brand-50 to-lilac-100 p-3 ring-1 ring-white/80 transition hover:brightness-[1.02] dark:from-peach-700/20 dark:via-brand-800/20 dark:to-lilac-800/30 dark:ring-white/5">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Flame size={16} className="text-peach-500" aria-hidden />
        {vi.home.streakValue(stats.streak.current)}
        <span className="ml-auto text-xs font-medium text-stone-500">{vi.home.goalValue(min, settings.dailyMinutes)}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80 dark:bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-peach-400 to-brand-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </Link>
  )
}

function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setMoreOpen(false), [location.pathname])
  const mobile = NAV_ITEMS.filter((n) => n.mobile)
  const rest = NAV_ITEMS.filter((n) => !n.mobile)

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-30 bg-stone-900/20 backdrop-blur-[2px] lg:hidden" onClick={() => setMoreOpen(false)}>
          <nav
            className="absolute inset-x-3 bottom-24 grid grid-cols-2 gap-1 rounded-[1.75rem] bg-white/95 p-2 shadow-xl ring-1 ring-brand-100 backdrop-blur-xl dark:bg-stone-900/95 dark:ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {[...rest, { to: '/huong-dan-cai', label: vi.nav.installGuide, icon: MonitorDown }, { to: '/gioi-thieu', label: vi.nav.about, icon: Info }].map(
              ({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass}>
                  <Icon size={18} aria-hidden />
                  {label}
                </NavLink>
              ),
            )}
          </nav>
        </div>
      )}
      <nav
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-5 gap-1 rounded-[1.75rem] border border-white/80 bg-white/85 p-1.5 shadow-[0_12px_32px_-12px_rgba(219,47,120,0.45)] ring-1 ring-brand-100/70 backdrop-blur-xl lg:hidden dark:border-white/5 dark:bg-stone-900/85 dark:ring-white/5"
        aria-label="Điều hướng"
      >
        {mobile.map(({ to, label, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium transition ${isActive ? 'bg-gradient-to-br from-brand-100 to-lilac-100 font-bold text-brand-700 dark:from-white/10 dark:to-white/5 dark:text-brand-100' : 'text-stone-500'}`
            }
          >
            <Icon size={20} aria-hidden />
            {short ?? label}
          </NavLink>
        ))}
        <button
          type="button"
          className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium ${moreOpen ? 'bg-brand-50 text-brand-700 dark:bg-white/10' : 'text-stone-500'}`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
        >
          <Ellipsis size={20} aria-hidden />
          {vi.nav.more}
        </button>
      </nav>
    </>
  )
}
