import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, FolderSync, Upload } from 'lucide-react'
import { vi } from '../../i18n/vi'
import { getMeta } from '../../db/db'
import { BackupError, countRows, importBackup, parseBackup, type BackupFile, type RestoreMode } from '../../db/backup'
import {
  autoBackupSupported,
  chooseBackupFolder,
  clearBackupFolder,
  downloadBackup,
  getBackupFolder,
  grantBackupFolder,
  runAutoBackupNow,
} from '../../lib/backupActions'
import { formatDateTimeVi } from '../../lib/date'
import { useUi } from '../../store/ui'
import { Modal } from '../common/Modal'
import { Section } from './SettingsPage'

export function BackupSection() {
  const t = vi.settings
  const toast = useUi((s) => s.toast)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [folderVersion, setFolderVersion] = useState(0)
  const lastBackupAt = useLiveQuery(() => getMeta<number>('lastBackupAt'), [])
  const folder = useLiveQuery(() => getBackupFolder(), [folderVersion])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    if (fileRef.current) fileRef.current.value = '' // cho phép chọn lại cùng file
    let text: string
    try {
      text = await file.text()
    } catch (e) {
      console.error('Không đọc được file:', e)
      toast(t.errors.readFailed, 'error')
      return
    }
    try {
      setPending(parseBackup(text))
    } catch (e) {
      console.error('Khôi phục thất bại:', e)
      toast(e instanceof BackupError ? t.errors[e.code] : t.errors.badShape, 'error')
    }
  }

  const restore = async (mode: RestoreMode) => {
    if (!pending) return
    await importBackup(pending, mode)
    setPending(null)
    toast(t.restoreDone, 'success')
  }

  const guard = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') toast(String((e as Error).message ?? e), 'error')
    }
    setFolderVersion((v) => v + 1)
  }

  return (
    <Section title={t.backup}>
      <p className="text-sm text-stone-600 dark:text-stone-400" data-testid="last-backup">
        {lastBackupAt ? t.backupLast(formatDateTimeVi(lastBackupAt)) : t.backupNever}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-primary"
          onClick={async () => {
            await downloadBackup()
            toast(t.backupDone, 'success')
          }}
        >
          <Download size={18} aria-hidden /> {t.backupExport}
        </button>
        <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
          <Upload size={18} aria-hidden /> {t.backupImport}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="restore-input"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>

      <div className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
        <div className="flex items-center gap-2 font-semibold">
          <FolderSync size={18} aria-hidden /> {t.autoBackup}
        </div>
        {!autoBackupSupported() ? (
          <p className="mt-2 text-sm text-stone-500">{t.autoBackupUnsupported}</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-stone-500">{t.autoBackupDesc}</p>
            {folder && <p className="mt-2 text-sm">{t.autoBackupFolder(folder.name)}</p>}
            {folder && folder.permission !== 'granted' && (
              <p className="mt-2 text-sm text-amber-700">
                {t.autoBackupNeedPermission}{' '}
                <button type="button" className="btn-secondary ml-1 py-1" onClick={() => void guard(grantBackupFolder)}>
                  {t.autoBackupGrant}
                </button>
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => void guard(chooseBackupFolder)}>
                {folder ? t.autoBackupChange : t.autoBackupChoose}
              </button>
              {folder?.permission === 'granted' && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    void guard(async () => {
                      await runAutoBackupNow()
                      toast(t.autoBackupDone, 'success')
                    })
                  }
                >
                  {t.autoBackupRunNow}
                </button>
              )}
              {folder && (
                <button type="button" className="btn-ghost" onClick={() => void guard(clearBackupFolder)}>
                  {t.autoBackupOff}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <Modal open={!!pending} title={t.restoreAsk} onClose={() => setPending(null)}>
        {pending && (
          <>
            <p className="mb-4 text-sm text-stone-500">{t.restoreFileInfo(formatDateTimeVi(Date.parse(pending.exportedAt)), countRows(pending))}</p>
            <div className="space-y-3">
              <button type="button" className="w-full rounded-xl border-2 border-stone-200 p-4 text-left hover:border-brand-500 dark:border-stone-700" onClick={() => void restore('merge')}>
                <div className="font-semibold">{t.restoreMerge}</div>
                <div className="text-sm text-stone-500">{t.restoreMergeDesc}</div>
              </button>
              <button type="button" className="w-full rounded-xl border-2 border-stone-200 p-4 text-left hover:border-red-500 dark:border-stone-700" onClick={() => void restore('replace')}>
                <div className="font-semibold">{t.restoreReplace}</div>
                <div className="text-sm text-stone-500">{t.restoreReplaceDesc}</div>
              </button>
            </div>
          </>
        )}
      </Modal>
    </Section>
  )
}
