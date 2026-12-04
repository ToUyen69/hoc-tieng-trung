import { useEffect } from 'react'
import { useUi } from '../../store/ui'

export function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

export function useGlobalShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUi.getState()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        ui.setSearchOpen(!ui.searchOpen)
        return
      }
      if (e.key === 'Escape' && (ui.shortcutsOpen || ui.searchOpen)) {
        ui.setShortcutsOpen(false)
        ui.setSearchOpen(false)
        return
      }
      if (e.key === '?' && !isTypingTarget(e.target)) {
        e.preventDefault()
        ui.setShortcutsOpen(!ui.shortcutsOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** Có hộp thoại nào đang mở không (để trang con không xử lý phím) */
export function anyModalOpen(): boolean {
  const ui = useUi.getState()
  return ui.shortcutsOpen || ui.searchOpen
}
