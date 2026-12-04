import { describe, expect, it } from 'vitest'
import type { MockTestResult, SrsCard } from '../db/types'
import { charCounts, grammarMasteredByLevel, heatLevel, heatmap, knownWordsByLevel, readiness, skillAccuracy } from './progressStats'
import { BADGES, earnedBadges, type BadgeContext } from './badges'
import { shouldRemind } from './reminder'

const card = (itemId: string, dimension: SrsCard['dimension'], state: number, stability: number): SrsCard => ({
  key: `${itemId}|${dimension}`,
  itemId,
  dimension,
  due: 0,
  stability,
  difficulty: 5,
  elapsedDays: 0,
  scheduledDays: 0,
  reps: 1,
  lapses: 0,
  state,
  lastReview: 0,
  updatedAt: 0,
})

describe('progressStats', () => {
  const cards = [
    card('hsk1-ni', 'recognize', 2, 30),
    card('hsk1-hao', 'recognize', 2, 5), // chưa đủ 21 ngày
    card('hsk2-yiqi', 'recognize', 2, 25),
    card('hsk3-yiding', 'listen', 2, 50), // không phải thẻ nhận biết
    card('hsk1-ni', 'write', 2, 40),
  ]
  it('đếm từ đã thuộc cộng dồn theo cấp', () => {
    expect(knownWordsByLevel(cards)).toEqual({ 1: 1, 2: 2, 3: 2 })
  })
  it('ngữ pháp nắm vững cộng dồn', () => {
    expect(grammarMasteredByLevel([{ grammarId: 'g1-01', mastered: true }, { grammarId: 'g3-150', mastered: true }, { grammarId: 'g2-71', mastered: false }])).toEqual({ 1: 1, 2: 1, 3: 2 })
  })
  it('chữ nhận biết và chữ viết được', () => {
    const hz = new Map([
      ['hsk1-ni', '你'],
      ['hsk1-hao', '好'],
      ['hsk2-yiqi', '一起'],
    ])
    const chars = [
      { char: '你', writeLevel: 2 },
      { char: '好', writeLevel: 2 },
      { char: '一', writeLevel: 2 },
      { char: '起', writeLevel: null },
    ]
    const r = charCounts(cards, hz, chars, [
      { sourceId: 'writechar:好', correct: true },
      { sourceId: 'writechar:一', correct: false },
      { sourceId: 'tracechar:一', correct: true },
    ])
    expect(r).toEqual({ recognized: 4, written: 2 })
  })
  it('độ chính xác kỹ năng chỉ tính 30 ngày', () => {
    const now = Date.UTC(2026, 11, 4)
    const a = skillAccuracy(
      [
        { skill: 'reading', correct: true, at: now - 1000 },
        { skill: 'reading', correct: false, at: now - 1000 },
        { skill: 'reading', correct: true, at: now - 40 * 86_400_000 },
      ],
      now,
    )
    expect(a.reading).toEqual({ correct: 1, total: 2 })
    expect(a.listening).toEqual({ correct: 0, total: 0 })
  })
  it('lịch nhiệt: cột cuối chứa hôm nay, ngày sau hôm nay để trống', () => {
    const cols = heatmap([{ day: '2026-12-04', minutes: 12 }, { day: '2026-12-04', minutes: 3 }], '2026-12-04', 4)
    expect(cols).toHaveLength(4)
    expect(cols[3][0].day).toBe('2026-11-30')
    expect(cols[3][4]).toEqual({ day: '2026-12-04', minutes: 15, future: false })
    expect(cols[3][6].future).toBe(true)
    expect(heatLevel(0, 20)).toBe(0)
    expect(heatLevel(25, 20)).toBe(3)
  })
  it('mức sẵn sàng theo công thức 40/20/40', () => {
    const test = (level: 1 | 2 | 3, takenAt: number, c: number): MockTestResult => ({ level, testId: 'x', takenAt, sectionScores: { reading: { correct: c, total: 10 } }, wrongItems: [] })
    const r = readiness(1, { 1: 150, 2: 150, 3: 150 }, { 1: 35, 2: 35, 3: 35 }, [test(1, 1, 2), test(1, 2, 8), test(2, 3, 10)])
    // 0.4·0.5 + 0.2·0.5 + 0.4·0.8 = 0.62
    expect(r.score).toBe(62)
    expect(r.exam).toBe(0.8)
    expect(readiness(3, { 1: 0, 2: 0, 3: 0 }, { 1: 0, 2: 0, 3: 0 }, []).exam).toBeNull()
  })
})

describe('huy hiệu', () => {
  const base: BadgeContext = { lessons: { 0: { done: 5, total: 5 }, 1: { done: 3, total: 10 } }, knownWords: 120, longestStreak: 7, mockCount: 0, bestMock: 0, totalXp: 10, grammarMastered: 0, charsWritten: 0 }
  it('tính đúng huy hiệu đã đạt', () => {
    expect(earnedBadges(base).map((b) => b.id)).toEqual(['nhap-mon', 'tu-100', 'chuoi-7'])
  })
  it('mã huy hiệu không trùng', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
})

describe('nhắc học', () => {
  const settings = { enabled: true, time: '20:00' }
  const at = (h: number) => new Date(2026, 11, 4, h, 30)
  it('nhắc khi đến giờ mà chưa đủ mục tiêu', () => {
    expect(shouldRemind({ settings, now: at(20), todayMinutes: 5, goal: 20, lastDay: undefined })).toBe(true)
  })
  it('không nhắc trước giờ, khi đã đủ phút, khi đã nhắc hôm nay hoặc khi tắt', () => {
    expect(shouldRemind({ settings, now: at(19), todayMinutes: 0, goal: 20, lastDay: undefined })).toBe(false)
    expect(shouldRemind({ settings, now: at(21), todayMinutes: 20, goal: 20, lastDay: undefined })).toBe(false)
    expect(shouldRemind({ settings, now: at(21), todayMinutes: 0, goal: 20, lastDay: '2026-12-04' })).toBe(false)
    expect(shouldRemind({ settings: { ...settings, enabled: false }, now: at(21), todayMinutes: 0, goal: 20, lastDay: undefined })).toBe(false)
  })
})
