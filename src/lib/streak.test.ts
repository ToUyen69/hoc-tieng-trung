import { describe, expect, it } from 'vitest'
import { computeStreak } from './streak'

describe('computeStreak', () => {
  it('đếm chuỗi tính cả hôm nay', () => {
    expect(computeStreak(['2026-12-02', '2026-12-03', '2026-12-04'], '2026-12-04')).toEqual({ current: 3, longest: 3, studiedToday: true })
  })
  it('chuỗi vẫn còn nếu hôm nay chưa học nhưng hôm qua có học', () => {
    expect(computeStreak(['2026-12-02', '2026-12-03'], '2026-12-04').current).toBe(2)
  })
  it('mất chuỗi khi bỏ một ngày', () => {
    expect(computeStreak(['2026-12-01', '2026-12-02'], '2026-12-04').current).toBe(0)
  })
  it('chuỗi dài nhất, qua cả tháng', () => {
    const s = computeStreak(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-04'], '2026-12-04')
    expect(s.longest).toBe(4)
    expect(s.current).toBe(2)
  })
  it('trùng ngày không bị đếm hai lần', () => {
    expect(computeStreak(['2026-12-04', '2026-12-04'], '2026-12-04').current).toBe(1)
  })
})
