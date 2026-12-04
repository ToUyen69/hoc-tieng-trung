import { Link } from 'react-router-dom'
import { MonitorDown } from 'lucide-react'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'

/** Nút cài app: dùng sự kiện beforeinstallprompt; tự ẩn khi đã cài */
export function InstallButton({ showGuideLink = true }: { showGuideLink?: boolean }) {
  const installEvent = useUi((s) => s.installEvent)
  const installed = useUi((s) => s.installed)
  const promptInstall = useUi((s) => s.promptInstall)

  if (installed) return null
  if (installEvent)
    return (
      <button type="button" className="btn-primary" onClick={() => void promptInstall()}>
        <MonitorDown size={18} aria-hidden /> {vi.install.button}
      </button>
    )
  if (!showGuideLink) return null
  return (
    <Link to="/huong-dan-cai" className="btn-secondary">
      <MonitorDown size={18} aria-hidden /> {vi.install.howTo}
    </Link>
  )
}
