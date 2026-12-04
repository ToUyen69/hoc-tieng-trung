import { getMeta, setMeta } from '../db/db'

export type PersistStatus = 'persisted' | 'not-persisted' | 'unsupported'

let requestedThisPage = false

/**
 * Xin trình duyệt bảo vệ dữ liệu (không tự xóa khi thiếu dung lượng).
 * Gọi trong một thao tác của người dùng (click/phím) ở lần lưu dữ liệu quan trọng đầu tiên.
 */
export async function requestPersistOnce(): Promise<void> {
  if (requestedThisPage || typeof navigator === 'undefined' || !navigator.storage?.persist) return
  requestedThisPage = true
  try {
    if (await navigator.storage.persisted()) return
    const granted = await navigator.storage.persist()
    await setMeta('persistRequestedAt', Date.now())
    await setMeta('persistGranted', granted)
  } catch {
    /* bỏ qua: không ảnh hưởng việc học */
  }
}

export async function requestPersistNow(): Promise<PersistStatus> {
  if (!navigator.storage?.persist) return 'unsupported'
  const granted = await navigator.storage.persist()
  await setMeta('persistGranted', granted)
  return granted ? 'persisted' : 'not-persisted'
}

export async function getPersistStatus(): Promise<PersistStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) return 'unsupported'
  return (await navigator.storage.persisted()) ? 'persisted' : 'not-persisted'
}

export async function getStorageUsageMb(): Promise<string | null> {
  if (!navigator.storage?.estimate) return null
  const { usage } = await navigator.storage.estimate()
  return usage == null ? null : (usage / 1024 / 1024).toFixed(1)
}

export async function wasPersistRequested(): Promise<boolean> {
  return (await getMeta<number>('persistRequestedAt')) != null
}
