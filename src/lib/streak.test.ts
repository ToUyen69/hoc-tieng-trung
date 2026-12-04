import { describe, expect, it } from 'vitest'
import { computeStreak, weekKey } from './streak'

// 2026-12-04 là thứ Sáu; tuần đó bắt đầu thứ Hai 2026-11-30
describe('computeStreak', () => {
  it('đếm chuỗi tính cả hôm nay', () => {
    expect(computeStreak(['2026-12-02', '2026-12-03', '2026-12-04'], '2026-12-04')).toMatchObject({ current: 3, longest: 3, studiedToday: true, frozenDays: [], freezeAvailable: true })
  })
  it('chuỗi vẫn còn nếu hôm nay chưa học nhưng hôm qua có học', () => {
    expect(computeStreak(['2026-12-02', '2026-12-03'], '2026-12-04').current).toBe(2)
  })
  it('mất chuỗi khi nghỉ hai ngày liền', () => {
    expect(computeStreak(['2026-11-30', '2026-12-01'], '2026-12-04').current).toBe(0)
  })
  it('nghỉ một ngày: tự dùng lượt giữ chuỗi của tuần', () => {
    const s = computeStreak(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-04'], '2026-12-04')
    expect(s.current).toBe(6)
    expect(s.longest).toBe(6)
    expect(s.frozenDays).toEqual(['2026-12-02'])
    expect(s.freezeAvailable).toBe(false)
  })
  it('chỉ 1 lượt mỗi tuần: nghỉ lần thứ hai trong cùng tuần thì mất chuỗi', () => {
    const s = computeStreak(['2026-11-30', '2026-12-02', '2026-12-04'], '2026-12-04')
    expect(s.current).toBe(1)
    expect(s.longest).toBe(2)
  })
  it('tuần mới có lượt mới', () => {
    // nghỉ 2026-11-25 (tuần 23/11) và 2026-12-02 (tuần 30/11)
    const s = computeStreak(['2026-11-24', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03'], '2026-12-03')
    expect(s.current).toBe(8)
    expect(s.frozenDays).toEqual(['2026-11-25', '2026-12-02'])
  })
  it('hôm qua nghỉ, hôm nay chưa học: chuỗi chờ được giữ', () => {
    const s = computeStreak(['2026-12-01', '2026-12-02'], '2026-12-04')
    expect(s.current).toBe(2)
    expect(s.freezePending).toBe(true)
    expect(s.freezeAvailable).toBe(false)
  })
  it('trùng ngày không bị đếm hai lần', () => {
    expect(computeStreak(['2026-12-04', '2026-12-04'], '2026-12-04').current).toBe(1)
  })
  it('weekKey trả về thứ Hai', () => {
    expect(weekKey('2026-12-04')).toBe('2026-11-30')
    expect(weekKey('2026-12-06')).toBe('2026-11-30')
    expect(weekKey('2026-11-30')).toBe('2026-11-30')
  })
})
