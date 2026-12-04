import Dexie, { type EntityTable } from 'dexie'
import type {
  ErrorReport,
  GrammarProgress,
  HandleEntry,
  LessonProgress,
  MetaEntry,
  MockTestResult,
  NotebookEntry,
  Position,
  ReviewLog,
  Settings,
  SkillStat,
  SrsCard,
  StudySession,
} from './types'

export const DB_NAME = 'hoc-tieng-trung'

/**
 * Phiên bản cấu trúc dữ liệu. Khi đổi cấu trúc:
 * 1. Tăng SCHEMA_VERSION.
 * 2. Thêm db.version(n).stores(...).upgrade(...) bên dưới — KHÔNG sửa các version cũ.
 * 3. Thêm bước tương ứng trong migrateBackup (backup.ts) để file sao lưu cũ vẫn nhập được.
 * 4. Viết unit test cho migration.
 */
export const SCHEMA_VERSION = 1

export class AppDB extends Dexie {
  position!: EntityTable<Position, 'id'>
  lessonProgress!: EntityTable<LessonProgress, 'lessonId'>
  srsCards!: EntityTable<SrsCard, 'key'>
  reviewLogs!: EntityTable<ReviewLog, 'id'>
  grammarProgress!: EntityTable<GrammarProgress, 'grammarId'>
  skillStats!: EntityTable<SkillStat, 'id'>
  mockTests!: EntityTable<MockTestResult, 'id'>
  notebook!: EntityTable<NotebookEntry, 'id'>
  errorReports!: EntityTable<ErrorReport, 'id'>
  sessions!: EntityTable<StudySession, 'id'>
  meta!: EntityTable<MetaEntry, 'key'>
  settings!: EntityTable<Settings, 'id'>
  handles!: EntityTable<HandleEntry, 'key'>

  constructor(name = DB_NAME) {
    super(name)
    this.version(1).stores({
      position: 'id',
      lessonProgress: 'lessonId, status, updatedAt',
      srsCards: 'key, itemId, dimension, due',
      reviewLogs: '++id, cardKey, reviewedAt',
      grammarProgress: 'grammarId, mastered',
      skillStats: '++id, skill, at',
      mockTests: '++id, level, takenAt',
      notebook: '++id, kind, refId, createdAt',
      errorReports: '++id, contentId, createdAt',
      sessions: '++id, day, start',
      meta: 'key',
      settings: 'id',
      handles: 'key',
    })
  }
}

export const db = new AppDB()

/** Các bảng được sao lưu (không gồm "handles") */
export const BACKUP_TABLES = [
  'position',
  'lessonProgress',
  'srsCards',
  'reviewLogs',
  'grammarProgress',
  'skillStats',
  'mockTests',
  'notebook',
  'errorReports',
  'sessions',
  'meta',
  'settings',
] as const

export type BackupTableName = (typeof BACKUP_TABLES)[number]

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const row = await db.meta.get(key)
  return row?.value as T | undefined
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value })
}
