import { beforeEach, describe, expect, it } from 'vitest'
import { db, SCHEMA_VERSION, setMeta } from './db'
import { BackupError, backupFileName, exportBackup, importBackup, parseBackup } from './backup'
import { recordAnswer, savePosition } from './progress'
import { resetDb } from './testUtils'
import { DEFAULT_SETTINGS } from './types'

async function seed() {
  await savePosition({ lessonId: 'demo', lessonTitle: 'Bài mẫu', stepIndex: 2, stepCount: 7, stepTitle: 'Ngữ pháp', itemIndex: 4, itemCount: 7 }, 1000)
  await recordAnswer('demo', 2, 4, { choice: 1, correct: true }, 'reading', 1100)
  await db.sessions.add({ start: 0, end: 600_000, minutes: 10, xp: 30, day: '2026-12-04' })
  await db.settings.put({ ...DEFAULT_SETTINGS, dailyMinutes: 30, updatedAt: 1200 })
  await setMeta('firstUseAt', 500)
  await db.handles.put({ key: 'backupDir', handle: { name: 'x' } })
}

async function snapshot() {
  const out: Record<string, unknown[]> = {}
  for (const t of db.tables) if (t.name !== 'handles') out[t.name] = await t.toArray()
  return out
}

describe('sao lưu và khôi phục', () => {
  beforeEach(resetDb)

  it('tên file có ngày', () => {
    expect(backupFileName(new Date(2026, 11, 4))).toBe('tieng-trung-backup-2026-12-04.json')
  })

  it('xuất → xóa dữ liệu → nhập (thay thế): tiến độ trở lại đủ', async () => {
    await seed()
    const before = await snapshot()
    const text = JSON.stringify(await exportBackup())
    expect(text).not.toContain('backupDir') // handle thư mục không được sao lưu

    await resetDb()
    expect(await db.position.count()).toBe(0)

    await importBackup(parseBackup(text), 'replace')
    expect(await snapshot()).toEqual(before)
  })

  it('gộp: giữ bản mới hơn, thêm nhật ký chưa có, không nhân đôi', async () => {
    await seed()
    const file = await exportBackup()

    // Trên máy hiện tại: học thêm (vị trí mới hơn) và có một phiên khác
    await savePosition({ lessonId: 'demo', lessonTitle: 'Bài mẫu', stepIndex: 5, stepCount: 7, stepTitle: 'Kiểm tra', itemIndex: 0, itemCount: 5 }, 9000)
    await db.sessions.clear()
    await db.sessions.add({ start: 1_000_000, end: 1_300_000, minutes: 5, xp: 0, day: '2026-12-05' })
    await setMeta('firstUseAt', 800)

    await importBackup(file, 'merge')
    expect((await db.position.get('current'))?.stepIndex).toBe(5) // bản trên máy mới hơn
    expect(await db.sessions.count()).toBe(2) // phiên trong file được thêm vào
    expect((await db.meta.get('firstUseAt'))?.value).toBe(500) // lấy ngày bắt đầu sớm nhất

    await importBackup(file, 'merge') // gộp lần nữa không nhân đôi
    expect(await db.sessions.count()).toBe(2)
    expect(await db.skillStats.count()).toBe(1)
  })

  it('từ chối file không hợp lệ', () => {
    const code = (fn: () => unknown) => {
      try {
        fn()
      } catch (e) {
        return (e as BackupError).code
      }
    }
    expect(code(() => parseBackup('không phải json'))).toBe('notJson')
    expect(code(() => parseBackup('{"app":"khac"}'))).toBe('wrongApp')
    const base = { app: 'hoc-tieng-trung', kind: 'backup', exportedAt: '2026-12-04T00:00:00Z' }
    expect(code(() => parseBackup(JSON.stringify({ ...base, schemaVersion: SCHEMA_VERSION + 1, tables: {} })))).toBe('newer')
    expect(code(() => parseBackup(JSON.stringify({ ...base, schemaVersion: 1, tables: { position: 'x' } })))).toBe('badShape')
    expect(code(() => parseBackup(JSON.stringify({ ...base, schemaVersion: 1, tables: { lessonProgress: [{ foo: 1 }] } })))).toBe('badShape')
  })
})
