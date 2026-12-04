import {
  BookOpen,
  ChartLine,
  ClipboardCheck,
  Dumbbell,
  House,
  Library,
  Languages,
  Map,
  NotebookPen,
  RefreshCw,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { vi } from '../../i18n/vi'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  mobile?: boolean
  /** Nhãn ngắn cho thanh điều hướng điện thoại */
  short?: string
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: vi.nav.home, icon: House, mobile: true },
  { to: '/lo-trinh', label: vi.nav.roadmap, icon: Map, mobile: true },
  { to: '/on-tap', label: vi.nav.review, icon: RefreshCw, mobile: true },
  { to: '/luyen', label: vi.nav.practice, icon: Dumbbell, mobile: true, short: vi.nav.practiceShort },
  { to: '/truyen', label: vi.nav.stories, icon: BookOpen },
  { to: '/tu-vung', label: vi.nav.words, icon: Library },
  { to: '/ngu-phap', label: vi.nav.grammar, icon: Languages },
  { to: '/so-tay', label: vi.nav.notebook, icon: NotebookPen },
  { to: '/thi-thu', label: vi.nav.mockTest, icon: ClipboardCheck },
  { to: '/tien-do', label: vi.nav.progress, icon: ChartLine },
  { to: '/cai-dat', label: vi.nav.settings, icon: Settings },
]
