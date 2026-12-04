import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addWordCards, buildQueue, countDueToday, newWordsStartedToday, reviewCard } from './srs'
import { resetDb } from './testUtils'
import { DAY } from '../lib/date'

const T0 = new Date(2026, 2, 1, 8, 0).getTime()

describe('thẻ ôn trong IndexedDB', () => {
  beforeEach(resetDb)

  it('tạo thẻ 2 chiều, thêm chiều viết cho từ phải viết tay, không tạo trùng', async () => {
    expect(await addWordCards([{ id: 'a', write: false }, { id: 'b', write: true }], T0)).toBe(5)
    expect(await addWordCards([{ id: 'a', write: false }], T0)).toBe(0)
    expect((await db.srsCards.where('itemId').equals('b').toArray()).map((c) => c.dimension).sort()).toEqual(['listen', 'recognize', 'write'])
  })

  it('hàng đợi: thẻ đến hạn trước, rồi từ mới theo giới hạn mỗi ngày', async () => {
    await addWordCards(['a', 'b', 'c', 'd'].map((id) => ({ id, write: false })), T0)
    let q = await buildQueue(2, T0)
    expect(q.due).toHaveLength(0)
    expect(q.newLeft).toBe(2)
    expect(q.fresh.map((c) => c.key)).toEqual(['a|recognize', 'b|recognize', 'a|listen', 'b|listen'])

    // học từ a: chỉ còn 1 từ mới cho hôm nay; thẻ a vừa học thành thẻ đến hạn (10 phút nữa)
    await reviewCard('a|recognize', 3, T0)
    expect(await newWordsStartedToday(T0)).toBe(1)
    q = await buildQueue(2, T0 + 1000)
    expect(q.due.map((c) => c.key)).toEqual(['a|recognize'])
    expect(q.newLeft).toBe(1)
    expect(new Set(q.fresh.map((c) => c.itemId))).toEqual(new Set(['a', 'b']))
    expect(await db.reviewLogs.count()).toBe(1)
    expect(await db.skillStats.count()).toBe(1)
  })

  it('thẻ hiện lại đúng ngày hẹn, không sớm hơn', async () => {
    await addWordCards([{ id: 'a', write: false }], T0)
    const c = await reviewCard('a|listen', 4, T0) // Dễ → hẹn vài ngày sau
    const dueDay = new Date(c.due)
    const dayBefore = new Date(dueDay.getFullYear(), dueDay.getMonth(), dueDay.getDate() - 1, 20, 0).getTime()
    const morningOf = new Date(dueDay.getFullYear(), dueDay.getMonth(), dueDay.getDate(), 0, 5).getTime()
    expect(c.due - T0).toBeGreaterThan(2 * DAY)
    expect(await countDueToday(dayBefore)).toBe(0)
    expect(await countDueToday(morningOf)).toBe(1)
    expect((await buildQueue(0, morningOf)).due.map((x) => x.key)).toEqual(['a|listen'])
    // sang ngày mới thì giới hạn từ mới được tính lại
    expect(await newWordsStartedToday(morningOf)).toBe(0)
  })
})
