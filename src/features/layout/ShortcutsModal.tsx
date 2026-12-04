import { Modal } from '../common/Modal'
import { useUi } from '../../store/ui'
import { vi } from '../../i18n/vi'

export function ShortcutsModal() {
  const open = useUi((s) => s.shortcutsOpen)
  const setOpen = useUi((s) => s.setShortcutsOpen)
  return (
    <Modal open={open} title={vi.shortcuts.title} onClose={() => setOpen(false)}>
      <table className="w-full text-sm">
        <tbody>
          {vi.shortcuts.list.map(([k, d]) => (
            <tr key={k} className="border-b border-stone-100 last:border-0 dark:border-stone-800">
              <td className="py-2 pr-4">
                <span className="kbd">{k}</span>
              </td>
              <td className="py-2">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  )
}
