import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw } from 'lucide-react'
import { vi } from '../../i18n/vi'
import { useUi } from '../../store/ui'

/** Thông báo "Có bản cập nhật — Tải lại". Tiến độ nằm trong IndexedDB nên cập nhật không làm mất dữ liệu. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Kiểm tra bản mới mỗi giờ khi app đang mở
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
  const toast = useUi((s) => s.toast)

  useEffect(() => {
    if (offlineReady) {
      toast(vi.update.offlineReady, 'success')
      setOfflineReady(false)
    }
  }, [offlineReady, setOfflineReady, toast])

  if (!needRefresh) return null
  return (
    <div role="alert" className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-stone-900 p-4 text-white shadow-xl">
      <RefreshCw size={20} className="shrink-0" aria-hidden />
      <div className="flex-1 text-sm">
        <div className="font-semibold">{vi.update.available}</div>
        <div className="text-stone-300">{vi.update.note}</div>
      </div>
      <button type="button" className="btn bg-white text-stone-900 hover:bg-stone-200" onClick={() => void updateServiceWorker(true)}>
        {vi.update.reload}
      </button>
      <button type="button" className="btn text-stone-300 hover:text-white" onClick={() => setNeedRefresh(false)}>
        {vi.update.later}
      </button>
    </div>
  )
}
