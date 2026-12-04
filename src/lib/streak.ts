import { addDays } from './date'

export interface StreakInfo {
  current: number
  longest: number
  studiedToday: boolean
}

/**
 * Tính chuỗi ngày học từ danh sách các ngày đã học (YYYY-MM-DD).
 * Chuỗi hiện tại vẫn còn nếu hôm nay chưa học nhưng hôm qua có học (còn cả ngày hôm nay để giữ chuỗi).
 * (Lượt "giữ chuỗi" mỗi tuần sẽ thêm ở Mốc 9.)
 */
export function computeStreak(days: Iterable<string>, today: string): StreakInfo {
  const set = new Set(days)
  const studiedToday = set.has(today)

  let current = 0
  let cursor = studiedToday ? today : addDays(today, -1)
  while (set.has(cursor)) {
    current++
    cursor = addDays(cursor, -1)
  }

  let longest = 0
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue // không phải ngày đầu chuỗi
    let len = 0
    let c = d
    while (set.has(c)) {
      len++
      c = addDays(c, 1)
    }
    longest = Math.max(longest, len)
  }

  return { current, longest, studiedToday }
}
