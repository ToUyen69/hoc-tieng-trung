import { describe, expect, it } from 'vitest'
import { DAY, dayKey, MINUTE } from './date'
import { computePlan, endOfDay, forecast, formatInterval, isDueToday, isKnown, isNew, newSrsCard, previewDue, rateCard, wordMemory } from './srs'

// 08:00 sáng ngày 1/3/2026 theo giờ máy
const T0 = new Date(2026, 2, 1, 8, 0).getTime()

describe('lịch ôn FSRS', () => {
  it('thẻ mới: đến hạn ngay nhưng chưa tính là "đến hạn ôn"', () => {
    const c = newSrsCard('hsk1-ni', 'recognize', T0)
    expect(c.key).toBe('hsk1-ni|recognize')
    expect(isNew(c)).toBe(true)
    expect(c.due).toBe(T0)
    expect(isDueToday(c, T0)).toBe(false)
  })

  it('4 nút cho thẻ mới: Quên 1 phút, Khó 5–6 phút, Được 10 phút, Dễ nhiều ngày', () => {
    const c = newSrsCard('w', 'recognize', T0)
    const p = previewDue(c, T0)
    expect(p[1] - T0).toBe(1 * MINUTE)
    expect(p[2] - T0).toBeGreaterThanOrEqual(5 * MINUTE)
    expect(p[2] - T0).toBeLessThan(6 * MINUTE)
    expect(p[3] - T0).toBe(10 * MINUTE)
    expect(p[4] - T0).toBeGreaterThanOrEqual(3 * DAY)
    // nút sau luôn cho khoảng dài hơn nút trước
    expect(p[1] < p[2] && p[2] < p[3] && p[3] < p[4]).toBe(true)
  })

  it('học xong bước ngắn hạn thì thẻ chuyển sang ôn theo ngày', () => {
    let c = newSrsCard('w', 'recognize', T0)
    c = rateCard(c, 3, T0).card // Được → 10 phút
    expect(isNew(c)).toBe(false)
    expect(isDueToday(c, T0)).toBe(true)
    const t1 = c.due
    c = rateCard(c, 3, t1).card // Được lần 2 → sang ngày khác
    expect(c.state).toBe(2) // Review
    expect(c.due - t1).toBeGreaterThanOrEqual(DAY)
    expect(isDueToday(c, t1)).toBe(false)
    // tới đúng ngày hẹn thì thẻ hiện lại
    expect(isDueToday(c, c.due)).toBe(true)
    expect(isDueToday(c, c.due - DAY)).toBe(false)
  })

  it('đến hạn tính theo ngày giờ máy: thẻ hẹn 23:00 hôm nay hiện từ sáng nay, thẻ 00:30 mai thì chưa', () => {
    const base = rateCard(rateCard(newSrsCard('w', 'recognize', T0), 4, T0).card, 3, T0 + 8 * DAY).card
    const tonight = { ...base, due: new Date(2026, 2, 1, 23, 0).getTime() }
    const tomorrow = { ...base, due: new Date(2026, 2, 2, 0, 30).getTime() }
    const overdue = { ...base, due: T0 - 3 * DAY }
    expect(isDueToday(tonight, T0)).toBe(true)
    expect(isDueToday(tomorrow, T0)).toBe(false)
    expect(isDueToday(tomorrow, new Date(2026, 2, 2, 0, 0).getTime())).toBe(true)
    expect(isDueToday(overdue, T0)).toBe(true)
    expect(endOfDay(T0)).toBe(new Date(2026, 2, 2).getTime() - 1)
  })

  it('Quên một thẻ đang ôn: khoảng nhớ giảm, số lần quên tăng', () => {
    let c = rateCard(newSrsCard('w', 'recognize', T0), 4, T0).card
    const t = c.due
    const before = c.stability
    c = rateCard(c, 1, t).card
    expect(c.lapses).toBe(1)
    expect(c.stability).toBeLessThan(before)
    expect(c.due - t).toBeLessThanOrEqual(10 * MINUTE)
  })

  it('dự báo 7 ngày: thẻ quá hạn dồn vào hôm nay, bỏ qua thẻ mới', () => {
    const r = rateCard(newSrsCard('a', 'recognize', T0), 4, T0).card
    const cards = [
      { ...r, due: T0 - DAY },
      { ...r, key: 'b', due: T0 + 2 * DAY },
      { ...r, key: 'c', due: T0 + 2 * DAY + MINUTE },
      { ...r, key: 'd', due: T0 + 30 * DAY },
      newSrsCard('e', 'listen', T0),
    ]
    const f = forecast(cards, T0, 7)
    expect(f).toHaveLength(7)
    expect(f[0]).toEqual({ day: dayKey(T0), count: 1 })
    expect(f[2].count).toBe(2)
    expect(f.reduce((a, x) => a + x.count, 0)).toBe(3)
  })

  it('ghi khoảng thời gian bằng tiếng Việt', () => {
    expect(formatInterval(MINUTE)).toBe('1 phút')
    expect(formatInterval(10 * MINUTE)).toBe('10 phút')
    expect(formatInterval(3 * 60 * MINUTE)).toBe('3 giờ')
    expect(formatInterval(4 * DAY)).toBe('4 ngày')
    expect(formatInterval(62 * DAY)).toBe('2 tháng')
    expect(formatInterval(365 * DAY)).toBe('1 năm')
  })

  it('trạng thái nhớ của một từ', () => {
    expect(wordMemory([])).toBe('new')
    const c = rateCard(newSrsCard('w', 'recognize', T0), 4, T0).card
    expect(wordMemory([c])).toBe('learning')
    expect(isKnown({ ...c, stability: 30 })).toBe(true)
    expect(wordMemory([{ ...c, stability: 30 }])).toBe('known')
  })
})

describe('kế hoạch học theo ngày thi', () => {
  it('chưa đặt ngày thi / ngày thi đã qua', () => {
    expect(computePlan({ examDate: null, today: '2026-03-01', target: 1, started: 0, newPerDay: 10 }).kind).toBe('noDate')
    expect(computePlan({ examDate: '2026-03-01', today: '2026-03-01', target: 1, started: 0, newPerDay: 10 }).kind).toBe('passed')
  })
  it('tính số từ mỗi ngày, chừa 20% cuối để ôn', () => {
    // còn 300 từ, 100 ngày → học trong 80 ngày → 4 từ/ngày
    expect(computePlan({ examDate: '2026-06-09', today: '2026-03-01', target: 1, started: 0, newPerDay: 10 })).toEqual({
      kind: 'plan',
      remaining: 300,
      days: 100,
      perDay: 4,
      behind: false,
    })
    // HSK 3 còn 900 từ trong 50 ngày → 23 từ/ngày, đặt 10 là chậm
    const p = computePlan({ examDate: '2026-04-20', today: '2026-03-01', target: 3, started: 100, newPerDay: 10 })
    expect(p).toMatchObject({ remaining: 900, days: 50, perDay: 23, behind: true })
  })
})
