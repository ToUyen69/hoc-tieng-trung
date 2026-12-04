import { exportBackup, backupFileName } from '../db/backup'
import { db, setMeta } from '../db/db'

/** Tải file sao lưu về máy */
export async function downloadBackup(): Promise<void> {
  const data = await exportBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  await setMeta('lastBackupAt', Date.now())
}

// ---- Tự sao lưu vào thư mục (File System Access API — Chrome, Edge) ----

interface DirHandle {
  name: string
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  getFileHandle(name: string, o: { create: boolean }): Promise<{
    createWritable(): Promise<{ write(d: Blob | string): Promise<void>; close(): Promise<void> }>
  }>
}

declare global {
  interface Window {
    showDirectoryPicker?: (o?: { id?: string; mode?: 'readwrite'; startIn?: string }) => Promise<DirHandle>
  }
}

const HANDLE_KEY = 'backupDir'

export function autoBackupSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

export async function chooseBackupFolder(): Promise<string | null> {
  if (!window.showDirectoryPicker) return null
  const handle = await window.showDirectoryPicker({ id: 'tieng-trung-backup', mode: 'readwrite', startIn: 'documents' })
  await db.handles.put({ key: HANDLE_KEY, handle })
  await writeBackupTo(handle)
  return handle.name
}

export async function clearBackupFolder(): Promise<void> {
  await db.handles.delete(HANDLE_KEY)
}

export async function getBackupFolder(): Promise<{ name: string; permission: PermissionState } | null> {
  const row = await db.handles.get(HANDLE_KEY)
  if (!row) return null
  const handle = row.handle as DirHandle
  let permission: PermissionState = 'prompt'
  try {
    permission = await handle.queryPermission({ mode: 'readwrite' })
  } catch {
    /* handle hỏng */
  }
  return { name: handle.name, permission }
}

/** Gọi trong một click để trình duyệt cho phép ghi lại vào thư mục */
export async function grantBackupFolder(): Promise<boolean> {
  const row = await db.handles.get(HANDLE_KEY)
  if (!row) return false
  const handle = row.handle as DirHandle
  const p = await handle.requestPermission({ mode: 'readwrite' })
  if (p === 'granted') await writeBackupTo(handle)
  return p === 'granted'
}

async function writeBackupTo(handle: DirHandle): Promise<void> {
  const data = await exportBackup()
  const file = await handle.getFileHandle(backupFileName(), { create: true })
  const w = await file.createWritable()
  await w.write(JSON.stringify(data, null, 2))
  await w.close()
  await setMeta('lastBackupAt', Date.now())
  await setMeta('lastAutoBackupAt', Date.now())
}

/** Tự sao lưu sau mỗi buổi học, nếu đã chọn thư mục và còn quyền ghi. Không bao giờ ném lỗi. */
export async function runAutoBackup(): Promise<boolean> {
  try {
    const row = await db.handles.get(HANDLE_KEY)
    if (!row) return false
    const handle = row.handle as DirHandle
    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') return false
    await writeBackupTo(handle)
    return true
  } catch {
    return false
  }
}

export async function runAutoBackupNow(): Promise<boolean> {
  const row = await db.handles.get(HANDLE_KEY)
  if (!row) return false
  await writeBackupTo(row.handle as DirHandle)
  return true
}
