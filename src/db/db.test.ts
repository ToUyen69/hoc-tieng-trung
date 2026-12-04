import { describe, expect, it } from 'vitest'
import { AppDB, BACKUP_TABLES, SCHEMA_VERSION } from './db'

describe('cấu trúc dữ liệu', () => {
  it('mở được DB ở phiên bản hiện tại, đủ các bảng sao lưu', async () => {
    const d = new AppDB('test-open')
    await d.open()
    expect(d.verno).toBe(SCHEMA_VERSION)
    for (const t of BACKUP_TABLES) expect(d.tables.map((x) => x.name)).toContain(t)
    d.close()
  })
})
