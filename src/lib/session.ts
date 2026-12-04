import { db } from '../db/db'
import { dayKey, MINUTE } from './date'

/** Sau 5 phút không thao tác thì phiên học tự đóng */
export const IDLE_LIMIT = 5 * MINUTE
const WRITE_EVERY = 15_000

interface Current {
  id: Promise<number>
  start: number
  last: number
  xp: number
  lastWrite: number
}

/**
 * Theo dõi phiên học. Mỗi thao tác gọi activity(); phiên được ghi xuống IndexedDB
 * định kỳ, nên tắt máy giữa chừng cũng chỉ mất tối đa vài giây.
 */
export class SessionTracker {
  private current: Current | null = null
  private now: () => number
  onFinalize?: (minutes: number) => void

  constructor(now: () => number = Date.now) {
    this.now = now
  }

  get active(): boolean {
    return this.current !== null
  }

  activity(): Promise<void> {
    const now = this.now()
    if (this.current && now - this.current.last > IDLE_LIMIT) {
      void this.finalize()
    }
    if (!this.current) {
      const start = now
      this.current = {
        id: db.sessions.add({ start, end: start, minutes: 0, xp: 0, day: dayKey(start) }) as Promise<number>,
        start,
        last: now,
        xp: 0,
        lastWrite: now,
      }
      return this.current.id.then(() => undefined)
    }
    this.current.last = now
    if (now - this.current.lastWrite >= WRITE_EVERY) return this.write()
    return Promise.resolve()
  }

  async addXp(n: number): Promise<void> {
    await this.activity()
    if (!this.current) return
    this.current.xp += n
    await this.write()
  }

  /** Gọi định kỳ: đóng phiên nếu đã quá thời gian chờ */
  tick(): Promise<void> {
    if (this.current && this.now() - this.current.last > IDLE_LIMIT) return this.finalize()
    return Promise.resolve()
  }

  async finalize(): Promise<void> {
    const cur = this.current
    if (!cur) return
    this.current = null
    await this.writeOf(cur)
    this.onFinalize?.(minutesOf(cur))
  }

  private write(): Promise<void> {
    return this.current ? this.writeOf(this.current) : Promise.resolve()
  }

  private async writeOf(cur: Current): Promise<void> {
    cur.lastWrite = this.now()
    const id = await cur.id
    await db.sessions.update(id, { end: cur.last, minutes: minutesOf(cur), xp: cur.xp })
  }
}

function minutesOf(cur: Current): number {
  return Math.round(((cur.last - cur.start) / MINUTE) * 10) / 10
}

export const sessionTracker = new SessionTracker()

/** Gắn tracker vào sự kiện của trình duyệt (gọi một lần khi khởi động app) */
export function startSessionTracking(onFinalize: () => void): () => void {
  sessionTracker.onFinalize = onFinalize
  let lastMove = 0
  const onActivity = () => void sessionTracker.activity()
  const onMove = () => {
    const t = Date.now()
    if (t - lastMove > 10_000) {
      lastMove = t
      onActivity()
    }
  }
  const onHide = () => {
    if (document.visibilityState === 'hidden') void sessionTracker.finalize()
  }
  const onPageHide = () => void sessionTracker.finalize()

  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
  events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
  window.addEventListener('mousemove', onMove, { passive: true })
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onPageHide)
  const timer = window.setInterval(() => void sessionTracker.tick(), 30_000)

  return () => {
    events.forEach((e) => window.removeEventListener(e, onActivity))
    window.removeEventListener('mousemove', onMove)
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onPageHide)
    window.clearInterval(timer)
  }
}
