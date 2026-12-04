import { useUi } from '../../store/ui'

export function Toasts() {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismissToast)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismiss(t.id)}
          className={`pointer-events-auto rounded-full px-5 py-2.5 text-sm font-semibold shadow-lg ${
            t.tone === 'error' ? 'bg-rose-600 text-white' : t.tone === 'success' ? 'bg-gradient-to-r from-brand-500 to-lilac-500 text-white' : 'bg-stone-800 text-white'
          }`}
        >
          {t.text}
        </button>
      ))}
    </div>
  )
}
