// Nhắc học bằng thông báo trình duyệt. Chỉ xin quyền khi bạn bật nhắc nhở.
// Web app không có máy chủ đẩy thông báo nên chỉ nhắc được khi app đang mở (kể cả ở tab nền).
import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMeta, setMeta } from '../db/db'
import { vi } from '../i18n/vi'
import { dayKey } from './date'

export interface ReminderSettings {
  enabled: boolean
  time: string // "HH:MM"
}

export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, time: '20:00' }
const KEY = 'reminder'
const LAST_KEY = 'reminderLastDay'

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window

export function useReminderSettings(): ReminderSettings {
  return useLiveQuery(async () => ({ ...DEFAULT_REMINDER, ...((await getMeta<ReminderSettings>(KEY)) ?? {}) }), []) ?? DEFAULT_REMINDER
}

export async function saveReminder(patch: Partial<ReminderSettings>) {
  const cur = { ...DEFAULT_REMINDER, ...((await getMeta<ReminderSettings>(KEY)) ?? {}) }
  await setMeta(KEY, { ...cur, ...patch })
}

/** Bật nhắc nhở: xin quyền thông báo (chỉ lúc này). Trả về false nếu bị từ chối / không hỗ trợ. */
export async function enableReminder(): Promise<boolean> {
  if (!notificationsSupported()) return false
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (perm !== 'granted') return false
  await saveReminder({ enabled: true })
  return true
}

/** Có nên nhắc lúc này không (hàm thuần để kiểm thử) */
export function shouldRemind(opts: { settings: ReminderSettings; now: Date; todayMinutes: number; goal: number; lastDay: string | undefined }): boolean {
  const { settings, now, todayMinutes, goal, lastDay } = opts
  if (!settings.enabled) return false
  const today = dayKey(now)
  if (lastDay === today) return false
  if (todayMinutes >= goal) return false
  const [h, m] = settings.time.split(':').map(Number)
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m
}

/** Kiểm tra mỗi phút khi app đang mở */
export function useReminder() {
  useEffect(() => {
    if (!notificationsSupported()) return
    const check = async () => {
      if (Notification.permission !== 'granted') return
      const settings = { ...DEFAULT_REMINDER, ...((await getMeta<ReminderSettings>(KEY)) ?? {}) }
      const now = new Date()
      const today = dayKey(now)
      const [user, sessions, lastDay] = await Promise.all([db.settings.get('user'), db.sessions.where('day').equals(today).toArray(), getMeta<string>(LAST_KEY)])
      const todayMinutes = sessions.reduce((a, s) => a + s.minutes, 0)
      const goal = user?.dailyMinutes ?? 20
      if (!shouldRemind({ settings, now, todayMinutes, goal, lastDay })) return
      await setMeta(LAST_KEY, today)
      try {
        new Notification(vi.reminder.title, { body: vi.reminder.body(Math.floor(todayMinutes), goal), icon: `${import.meta.env.BASE_URL}favicon.svg`, tag: 'nhac-hoc' })
      } catch {
        // Một số trình duyệt di động chỉ cho thông báo qua service worker
        const reg = await navigator.serviceWorker?.getRegistration()
        await reg?.showNotification(vi.reminder.title, { body: vi.reminder.body(Math.floor(todayMinutes), goal), tag: 'nhac-hoc' })
      }
    }
    void check()
    const timer = window.setInterval(() => void check(), 60_000)
    return () => window.clearInterval(timer)
  }, [])
}
