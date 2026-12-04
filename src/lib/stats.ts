import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { computeStreak, type StreakInfo } from './streak'
import { dayKey } from './date'

export interface HabitStats {
  streak: StreakInfo
  todayMinutes: number
  totalMinutes: number
  totalXp: number
  sessionCount: number
}

export function useHabitStats(): HabitStats | undefined {
  return useLiveQuery(async () => {
    const sessions = await db.sessions.toArray()
    const today = dayKey()
    const days = sessions.filter((s) => s.minutes > 0 || s.xp > 0).map((s) => s.day)
    return {
      streak: computeStreak(days, today),
      todayMinutes: sessions.filter((s) => s.day === today).reduce((a, s) => a + s.minutes, 0),
      totalMinutes: sessions.reduce((a, s) => a + s.minutes, 0),
      totalXp: sessions.reduce((a, s) => a + s.xp, 0),
      sessionCount: sessions.filter((s) => s.minutes >= 1).length,
    }
  }, [])
}
