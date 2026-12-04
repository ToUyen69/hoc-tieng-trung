import { create } from 'zustand'

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface Toast {
  id: number
  text: string
  tone: 'info' | 'success' | 'error'
}

interface UiState {
  installEvent: BeforeInstallPromptEvent | null
  installed: boolean
  shortcutsOpen: boolean
  searchOpen: boolean
  toasts: Toast[]
  setShortcutsOpen(v: boolean): void
  setSearchOpen(v: boolean): void
  toast(text: string, tone?: Toast['tone']): void
  dismissToast(id: number): void
  promptInstall(): Promise<void>
}

let toastId = 0

export const useUi = create<UiState>((set, get) => ({
  installEvent: null,
  installed: false,
  shortcutsOpen: false,
  searchOpen: false,
  toasts: [],
  setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
  setSearchOpen: (v) => set({ searchOpen: v }),
  toast: (text, tone = 'info') => {
    const id = ++toastId
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }))
    setTimeout(() => get().dismissToast(id), 4000)
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  promptInstall: async () => {
    const e = get().installEvent
    if (!e) return
    await e.prompt()
    const { outcome } = await e.userChoice
    set({ installEvent: null, installed: outcome === 'accepted' })
  },
}))

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** Bắt sự kiện cài app sớm nhất có thể (gọi trước khi render) */
export function listenInstallEvents(): void {
  if (isStandalone()) useUi.setState({ installed: true })
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    useUi.setState({ installEvent: e as BeforeInstallPromptEvent })
  })
  window.addEventListener('appinstalled', () => useUi.setState({ installEvent: null, installed: true }))
}
