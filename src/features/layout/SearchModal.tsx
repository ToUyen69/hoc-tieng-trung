import { Search } from 'lucide-react'
import { Modal } from '../common/Modal'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'

/** Ô tra cứu nhanh Ctrl+K — tra cứu thật sẽ làm ở Mốc 5 */
export function SearchModal() {
  const open = useUi((s) => s.searchOpen)
  const setOpen = useUi((s) => s.setSearchOpen)
  return (
    <Modal open={open} title={vi.search.title} onClose={() => setOpen(false)}>
      <label className="flex items-center gap-2 rounded-xl border border-stone-300 px-3 py-2 dark:border-stone-600">
        <Search size={18} className="text-stone-400" aria-hidden />
        <input autoFocus disabled className="w-full bg-transparent outline-none" placeholder={vi.search.placeholder} />
      </label>
      <p className="mt-3 text-sm text-stone-500">{vi.common.comingSoon(5)}</p>
    </Modal>
  )
}
