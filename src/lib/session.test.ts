import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { resetDb } from '../db/testUtils'
import { IDLE_LIMIT, SessionTracker } from './session'

describe('phiên học', () => {
  beforeEach(resetDb)

  it('ghi số phút và XP, tự đóng sau 5 phút không thao tác', async () => {
    let now = new Date(2026, 11, 4, 20, 0).getTime()
    const t = new SessionTracker(() => now)
    let finalized = 0
    t.onFinalize = () => finalized++

    for (let i = 0; i < 3; i++) {
      await t.activity()
      now += 2 * 60_000
    }
    await t.addXp(10) // phút thứ 6

    now += IDLE_LIMIT + 1000
    await t.tick()

    expect(finalized).toBe(1)
    expect(t.active).toBe(false)
    const [s] = await db.sessions.toArray()
    expect(s).toMatchObject({ minutes: 6, xp: 10, day: '2026-12-04' })
  })

  it('thao tác sau khi nghỉ lâu thì mở phiên mới', async () => {
    let now = 0
    const t = new SessionTracker(() => now)
    await t.activity()
    now += 60_000
    await t.activity()
    now += IDLE_LIMIT + 60_000
    await t.activity()
    await t.finalize()
    const sessions = await db.sessions.toArray()
    expect(sessions).toHaveLength(2)
    expect(sessions[0].minutes).toBe(1)
  })
})
