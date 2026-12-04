import { useEffect, useState } from 'react'
import { ShieldCheck, ShieldAlert } from 'lucide-react'
import { vi } from '../../i18n/vi'
import { getPersistStatus, getStorageUsageMb, requestPersistNow, type PersistStatus } from '../../lib/persist'
import { Row, Section } from './SettingsPage'

export function StorageSection() {
  const t = vi.settings
  const [status, setStatus] = useState<PersistStatus | null>(null)
  const [usage, setUsage] = useState<string | null>(null)
  useEffect(() => {
    void getPersistStatus().then(setStatus)
    void getStorageUsageMb().then(setUsage)
  }, [])

  return (
    <Section title={t.storage}>
      <Row label={t.storageStatus}>
        <span className="flex items-center gap-2 text-sm font-semibold" data-testid="storage-status">
          {status === 'persisted' ? (
            <>
              <ShieldCheck size={18} className="text-emerald-600" aria-hidden /> {t.storagePersisted}
            </>
          ) : status === 'not-persisted' ? (
            <>
              <ShieldAlert size={18} className="text-amber-600" aria-hidden /> {t.storageNotPersisted}
              <button type="button" className="btn-secondary ml-2 py-1" onClick={async () => setStatus(await requestPersistNow())}>
                {t.storageProtect}
              </button>
            </>
          ) : status === 'unsupported' ? (
            t.storageUnknown
          ) : null}
        </span>
      </Row>
      {usage && <p className="text-sm text-stone-500">{t.storageUsage(usage)}</p>}
      <p className="text-sm text-stone-600 dark:text-stone-400">{t.storageNote}</p>
      <p className="text-xs text-stone-500">{t.storageProtectedNote}</p>
    </Section>
  )
}
