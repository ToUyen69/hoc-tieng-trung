import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Ellipsis, Info, Keyboard, MonitorDown } from 'lucide-react'
import { NAV_ITEMS } from './nav'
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

const linkBase = 'flex items-center gap-3 rounded-full px-4 py-2 text-sm font-medium transition-colors'
const linkClass = ({ isActive }: { isActive: boolean }) =>
  `${linkBase} ${
    isActive
      ? 'bg-gradient-to-r from-brand-100 to-lilac-100 font-semibold text-brand-800 dark:from-brand-800/40 dark:to-lilac-700/30 dark:text-brand-100'
      : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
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
      <main className={`flex-1 ${inLesson ? '' : 'pb-24 lg:pb-0'}`}>
        <div className={inLesson ? '' : 'mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10'}>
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
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-brand-100 bg-white/80 px-3 py-5 backdrop-blur lg:flex dark:border-stone-800 dark:bg-stone-950/70">
      <Link to="/" className="mb-6 flex items-center gap-3 px-3">
        <img src="./favicon.svg" alt="" className="h-9 w-9" />
        <div>
          <div className="font-display text-sm font-bold leading-tight text-brand-700 dark:text-brand-200">{vi.app.name}</div>
          <div className="text-xs text-stone-500">{vi.app.tagline}</div>
        </div>
      </Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Điều hướng chính">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
            <Icon size={18} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-4 flex flex-col gap-1 border-t border-stone-200 pt-4 dark:border-stone-800">
        <NavLink to="/huong-dan-cai" className={linkClass}>
          <MonitorDown size={18} aria-hidden />
          {vi.nav.installGuide}
        </NavLink>
        <NavLink to="/gioi-thieu" className={linkClass}>
          <Info size={18} aria-hidden />
          {vi.nav.about}
        </NavLink>
        <button type="button" className={`${linkBase} text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800`} onClick={() => setShortcutsOpen(true)}>
          <Keyboard size={18} aria-hidden />
          {vi.nav.shortcuts} <span className="kbd ml-auto">?</span>
        </button>
      </div>
    </aside>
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
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMoreOpen(false)}>
          <nav
            className="absolute inset-x-3 bottom-20 grid grid-cols-2 gap-1 rounded-2xl bg-white p-2 shadow-xl dark:bg-stone-900"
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
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 rounded-t-3xl border-t-2 border-brand-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-stone-800 dark:bg-stone-950/95"
        aria-label="Điều hướng"
      >
        {mobile.map(({ to, label, short, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-[11px] font-medium ${isActive ? 'font-bold text-brand-600 dark:text-brand-200' : 'text-stone-500'}`
            }
          >
            <Icon size={20} aria-hidden />
            {short ?? label}
          </NavLink>
        ))}
        <button
          type="button"
          className={`flex flex-col items-center gap-1 py-2 text-[11px] font-medium ${moreOpen ? 'text-brand-700' : 'text-stone-500'}`}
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
