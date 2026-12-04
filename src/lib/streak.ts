import { addDays } from './date'

export interface StreakInfo {
  /** Số ngày đã học trong chuỗi hiện tại (ngày được "giữ chuỗi" không tính thêm) */
  current: number
  longest: number
  studiedToday: boolean
  /** Các ngày nghỉ được tự động "giữ chuỗi" trong chuỗi hiện tại */
  frozenDays: string[]
  /** Hôm qua bị bỏ lỡ nhưng chuỗi còn giữ được nếu hôm nay học (dùng lượt giữ chuỗi tuần này) */
  freezePending: boolean
  /** Tuần này còn lượt giữ chuỗi chưa dùng */
  freezeAvailable: boolean
}

/** Thứ Hai đầu tuần (theo ISO: tuần bắt đầu thứ Hai) của một ngày YYYY-MM-DD */
export function weekKey(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  const dow = new Date(y, m - 1, d).getDay() // 0 = Chủ nhật
  return addDays(day, -((dow + 6) % 7))
}

/**
 * Tính chuỗi ngày học từ danh sách các ngày đã học (YYYY-MM-DD).
 * - Chuỗi hiện tại vẫn còn nếu hôm nay chưa học nhưng hôm qua có học (còn cả ngày hôm nay để giữ chuỗi).
 * - Mỗi tuần (thứ Hai → Chủ nhật) có 1 lượt "giữ chuỗi": nghỉ đúng 1 ngày thì chuỗi không bị mất.
 *   Lượt được dùng tự động cho ngày nghỉ đó; nghỉ 2 ngày liền thì mất chuỗi.
 */
export function computeStreak(days: Iterable<string>, today: string): StreakInfo {
  const sorted = [...new Set(days)].filter((d) => d <= today).sort()
  const studiedToday = sorted.at(-1) === today
  const usedWeeks = new Set<string>()

  let longest = 0
  let len = 0
  let frozen: string[] = []
  let prev: string | null = null
  for (const d of sorted) {
    if (prev && addDays(prev, 1) === d) len++
    else if (prev && addDays(prev, 2) === d && !usedWeeks.has(weekKey(addDays(prev, 1)))) {
      const gap = addDays(prev, 1)
      usedWeeks.add(weekKey(gap))
      frozen.push(gap)
      len++
    } else {
      len = 1
      frozen = []
    }
    longest = Math.max(longest, len)
    prev = d
  }

  const yesterday = addDays(today, -1)
  let current = 0
  let freezePending = false
  if (prev === today || prev === yesterday) current = len
  else if (prev === addDays(today, -2) && !usedWeeks.has(weekKey(yesterday))) {
    current = len
    freezePending = true
  }
  if (!current) frozen = []

  return {
    current,
    longest,
    studiedToday,
    frozenDays: frozen,
    freezePending,
    freezeAvailable: !usedWeeks.has(weekKey(today)) && !(freezePending && weekKey(yesterday) === weekKey(today)),
  }
}
