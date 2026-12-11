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
  /** Nhóm trên thanh bên: học, tra cứu, theo dõi */
  group: 'learn' | 'lookup' | 'track'
}

export const NAV_GROUPS: { key: NavItem['group']; label: string }[] = [
  { key: 'learn', label: 'Học' },
  { key: 'lookup', label: 'Tra cứu' },
  { key: 'track', label: 'Theo dõi' },
]

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: vi.nav.home, icon: House, mobile: true, group: 'learn' },
  { to: '/lo-trinh', label: vi.nav.roadmap, icon: Map, mobile: true, group: 'learn' },
  { to: '/on-tap', label: vi.nav.review, icon: RefreshCw, mobile: true, group: 'learn' },
  { to: '/luyen', label: vi.nav.practice, icon: Dumbbell, mobile: true, short: vi.nav.practiceShort, group: 'learn' },
  { to: '/truyen', label: vi.nav.stories, icon: BookOpen, group: 'learn' },
  { to: '/tu-vung', label: vi.nav.words, icon: Library, group: 'lookup' },
  { to: '/ngu-phap', label: vi.nav.grammar, icon: Languages, group: 'lookup' },
  { to: '/so-tay', label: vi.nav.notebook, icon: NotebookPen, group: 'lookup' },
  { to: '/thi-thu', label: vi.nav.mockTest, icon: ClipboardCheck, group: 'track' },
  { to: '/tien-do', label: vi.nav.progress, icon: ChartLine, group: 'track' },
  { to: '/cai-dat', label: vi.nav.settings, icon: Settings, group: 'track' },
]
