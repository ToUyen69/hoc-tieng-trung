import { BACKUP_TABLES, db, SCHEMA_VERSION, type BackupTableName } from './db'
import { dayKey } from '../lib/date'

export const BACKUP_APP_ID = 'hoc-tieng-trung'

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  kind: 'backup'
  schemaVersion: number
  exportedAt: string
  tables: Partial<Record<BackupTableName, Record<string, unknown>[]>>
}

export type BackupErrorCode = 'notJson' | 'wrongApp' | 'newer' | 'badShape'

export class BackupError extends Error {
  code: BackupErrorCode
  constructor(code: BackupErrorCode) {
    super(code)
    this.code = code
  }
}

/** Khóa chính của từng bảng; null = bảng tự tăng id (gộp theo nội dung) */
const PRIMARY_KEY: Record<BackupTableName, string | null> = {
  position: 'id',
  lessonProgress: 'lessonId',
  srsCards: 'key',
  reviewLogs: null,
  grammarProgress: 'grammarId',
  skillStats: null,
  mockTests: null,
  notebook: null,
  errorReports: null,
  sessions: null,
  meta: 'key',
  settings: 'id',
}

export function backupFileName(date = new Date()): string {
  return `tieng-trung-backup-${dayKey(date)}.json`
}

export async function exportBackup(now = new Date()): Promise<BackupFile> {
  const tables: BackupFile['tables'] = {}
  await db.transaction('r', BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const name of BACKUP_TABLES) {
      tables[name] = (await db.table(name).toArray()) as Record<string, unknown>[]
    }
  })
  return { app: BACKUP_APP_ID, kind: 'backup', schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), tables }
}

export function countRows(file: BackupFile): number {
  return Object.values(file.tables).reduce((s, rows) => s + (rows?.length ?? 0), 0)
}

/** Đọc và kiểm tra file sao lưu. Ném BackupError nếu không hợp lệ. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('notJson')
  }
  return validateBackup(raw)
}

export function validateBackup(raw: unknown): BackupFile {
  if (!isObj(raw) || raw.app !== BACKUP_APP_ID || raw.kind !== 'backup') throw new BackupError('wrongApp')
  if (typeof raw.schemaVersion !== 'number' || !Number.isInteger(raw.schemaVersion) || raw.schemaVersion < 1)
    throw new BackupError('badShape')
  if (raw.schemaVersion > SCHEMA_VERSION) throw new BackupError('newer')
  if (!isObj(raw.tables) || typeof raw.exportedAt !== 'string') throw new BackupError('badShape')

  const tables: BackupFile['tables'] = {}
  for (const name of BACKUP_TABLES) {
    const rows = raw.tables[name]
    if (rows === undefined) continue
    if (!Array.isArray(rows) || !rows.every(isObj)) throw new BackupError('badShape')
    const pk = PRIMARY_KEY[name]
    if (pk && !rows.every((r) => typeof r[pk] === 'string')) throw new BackupError('badShape')
    tables[name] = rows
  }
  return migrateBackup({ ...(raw as unknown as BackupFile), tables })
}

/** Nâng file sao lưu cũ lên SCHEMA_VERSION hiện tại. Thêm một bước mỗi khi tăng version. */
export function migrateBackup(file: BackupFile): BackupFile {
  let f = file
  // Ví dụ khi có version 2:
  // if (f.schemaVersion === 1) f = { ...f, schemaVersion: 2, tables: { ...f.tables, newTable: [] } }
  f = { ...f, schemaVersion: SCHEMA_VERSION }
  return f
}

export type RestoreMode = 'merge' | 'replace'

const META_MERGE: Record<string, (a: unknown, b: unknown) => unknown> = {
  firstUseAt: (a, b) => Math.min(Number(a), Number(b)),
  lastBackupAt: (a, b) => Math.max(Number(a), Number(b)),
}

export async function importBackup(file: BackupFile, mode: RestoreMode): Promise<void> {
  const names = BACKUP_TABLES.filter((n) => file.tables[n])
  await db.transaction('rw', BACKUP_TABLES.map((t) => db.table(t)), async () => {
    if (mode === 'replace') {
      for (const name of BACKUP_TABLES) await db.table(name).clear()
      for (const name of names) await db.table(name).bulkPut(file.tables[name]!)
      return
    }
    for (const name of names) await mergeTable(name, file.tables[name]!)
  })
}

async function mergeTable(name: BackupTableName, rows: Record<string, unknown>[]): Promise<void> {
  const table = db.table(name)
  const pk = PRIMARY_KEY[name]

  if (pk === null) {
    // Bảng nhật ký: thêm những dòng chưa có (so theo nội dung, bỏ qua id)
    const existing = new Set((await table.toArray()).map((r) => signature(r as Record<string, unknown>)))
    const toAdd = rows.filter((r) => !existing.has(signature(r))).map(({ id: _id, ...rest }) => rest)
    if (toAdd.length) await table.bulkAdd(toAdd)
    return
  }

  for (const incoming of rows) {
    const key = incoming[pk] as string
    const current = (await table.get(key)) as Record<string, unknown> | undefined
    if (!current) {
      await table.put(incoming)
    } else if (name === 'meta') {
      const merge = META_MERGE[key]
      if (merge) await table.put({ key, value: merge(current.value, incoming.value) })
    } else if (Number(incoming.updatedAt ?? 0) > Number(current.updatedAt ?? 0)) {
      await table.put(incoming)
    }
  }
}

function signature(row: Record<string, unknown>): string {
  const { id: _id, ...rest } = row
  return stableStringify(rest)
}

function stableStringify(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stableStringify).join(',')}]`
  if (isObj(x))
    return `{${Object.keys(x)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(x[k])}`)
      .join(',')}}`
  return JSON.stringify(x) ?? 'null'
}

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
