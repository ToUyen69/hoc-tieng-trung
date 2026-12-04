import { Flag } from 'lucide-react'
import { vi } from '../../i18n/vi'
import { reportContentError } from '../../db/progress'
import { useUi } from '../../store/ui'

/** Nút "Báo lỗi" gắn với mỗi mục nội dung; báo lỗi lưu trên máy để sửa sau */
export function ReportButton({ contentId }: { contentId: string }) {
  const toast = useUi((s) => s.toast)
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-brand-700"
      onClick={async () => {
        const msg = window.prompt(vi.common.reportPrompt)
        if (!msg?.trim()) return
        await reportContentError(contentId, msg.trim())
        toast(vi.common.reportThanks, 'success')
      }}
    >
      <Flag size={12} aria-hidden /> {vi.common.reportError}
    </button>
  )
}
