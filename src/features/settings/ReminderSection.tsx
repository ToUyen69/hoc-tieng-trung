import { vi } from '../../i18n/vi'
import { enableReminder, notificationsSupported, saveReminder, useReminderSettings } from '../../lib/reminder'
import { useUi } from '../../store/ui'
import { Row, Section, Toggle } from './SettingsPage'

export function ReminderSection() {
  const t = vi.reminder
  const r = useReminderSettings()
  const toast = useUi((s) => s.toast)
  const supported = notificationsSupported()
  const denied = supported && Notification.permission === 'denied'

  return (
    <Section title={t.section}>
      {!supported ? (
        <p className="text-sm text-stone-500">{t.unsupported}</p>
      ) : (
        <>
          <Toggle
            label={t.enable}
            checked={r.enabled}
            onChange={async (on) => {
              if (!on) return void saveReminder({ enabled: false })
              const ok = await enableReminder()
              toast(ok ? t.enabled : t.denied, ok ? 'success' : 'error')
            }}
          />
          <Row label={t.time}>
            <input
              type="time"
              value={r.time}
              onChange={(e) => e.target.value && void saveReminder({ time: e.target.value })}
              className="rounded-lg border border-stone-300 bg-transparent px-3 py-1.5 dark:border-stone-600"
              data-testid="reminder-time"
            />
          </Row>
          <p className="text-sm text-stone-500">{denied ? t.deniedHelp : t.note}</p>
        </>
      )}
    </Section>
  )
}
