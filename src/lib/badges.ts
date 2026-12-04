// Huy hiệu: tính trực tiếp từ dữ liệu học (không lưu riêng), chỉ lưu danh sách đã thông báo.
import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getMeta, setMeta } from '../db/db'
import { listLessons } from '../content'
import { useUi } from '../store/ui'
import { vi } from '../i18n/vi'
import { computeStreak } from './streak'
import { examPercent, knownWordsByLevel } from './progressStats'
import { dayKey } from './date'

export interface BadgeContext {
  /** Số bài đã xong / tổng số bài theo giai đoạn (0 = Nhập môn) */
  lessons: Record<number, { done: number; total: number }>
  knownWords: number
  longestStreak: number
  mockCount: number
  bestMock: number // %
  totalXp: number
  grammarMastered: number
  charsWritten: number
}

export interface Badge {
  id: string
  icon: string
  title: string
  desc: string
  earned: (c: BadgeContext) => boolean
}

const stageDone = (c: BadgeContext, s: number) => {
  const x = c.lessons[s]
  return !!x && x.total > 0 && x.done >= x.total
}

export const BADGES: Badge[] = [
  { id: 'nhap-mon', icon: '🌱', title: 'Xong Nhập môn', desc: 'Học xong mọi bài phần Nhập môn (pinyin, thanh điệu, nét chữ).', earned: (c) => stageDone(c, 0) },
  { id: 'tu-100', icon: '📚', title: '100 từ đầu tiên', desc: 'Thuộc 100 từ (thẻ nhận biết nhớ ổn định từ 21 ngày).', earned: (c) => c.knownWords >= 100 },
  { id: 'hsk1', icon: '🎀', title: 'Xong HSK 1', desc: 'Học xong cả 10 bài HSK 1.', earned: (c) => stageDone(c, 1) },
  { id: 'hsk2', icon: '🌸', title: 'Xong HSK 2', desc: 'Học xong cả 10 bài HSK 2.', earned: (c) => stageDone(c, 2) },
  { id: 'hsk3', icon: '👑', title: 'Xong HSK 3', desc: 'Học xong cả 20 bài HSK 3.', earned: (c) => stageDone(c, 3) },
  { id: 'tu-500', icon: '💎', title: '500 từ', desc: 'Thuộc 500 từ — đủ lượng từ HSK 2.', earned: (c) => c.knownWords >= 500 },
  { id: 'chuoi-7', icon: '🔥', title: 'Chuỗi 7 ngày', desc: 'Học 7 ngày liên tiếp.', earned: (c) => c.longestStreak >= 7 },
  { id: 'chuoi-30', icon: '🌟', title: 'Chuỗi 30 ngày', desc: 'Học 30 ngày liên tiếp.', earned: (c) => c.longestStreak >= 30 },
  { id: 'thi-dau', icon: '📝', title: 'Đề thi thử đầu tiên', desc: 'Làm xong một đề thi thử.', earned: (c) => c.mockCount >= 1 },
  { id: 'thi-80', icon: '🏆', title: 'Đạt 80% đề thi thử', desc: 'Đạt từ 80% ở một đề thi thử.', earned: (c) => c.bestMock >= 80 },
  { id: 'ngu-phap-50', icon: '🧩', title: '50 điểm ngữ pháp', desc: 'Nắm vững 50 điểm ngữ pháp.', earned: (c) => c.grammarMastered >= 50 },
  { id: 'viet-50', icon: '✍️', title: 'Viết được 50 chữ', desc: 'Viết đúng 50 chữ Hán khi che mẫu.', earned: (c) => c.charsWritten >= 50 },
  { id: 'xp-1000', icon: '⭐', title: '1000 XP', desc: 'Tích lũy 1000 điểm kinh nghiệm.', earned: (c) => c.totalXp >= 1000 },
]

export const earnedBadges = (c: BadgeContext) => BADGES.filter((b) => b.earned(c))

/** Đọc dữ liệu cần cho huy hiệu từ IndexedDB (không cần tải file từ vựng) */
export async function loadBadgeContext(): Promise<BadgeContext> {
  const [progress, cards, sessions, tests, grammar, writes] = await Promise.all([
    db.lessonProgress.toArray(),
    db.srsCards.where('dimension').equals('recognize').toArray(),
    db.sessions.toArray(),
    db.mockTests.toArray(),
    db.grammarProgress.toArray(),
    db.skillStats.where('skill').equals('writing').toArray(),
  ])
  const done = new Set(progress.filter((p) => p.status === 'done').map((p) => p.lessonId))
  const lessons: BadgeContext['lessons'] = {}
  for (const m of listLessons()) {
    const x = (lessons[m.stage] ??= { done: 0, total: 0 })
    x.total++
    if (done.has(m.id)) x.done++
  }
  const days = sessions.filter((s) => s.minutes > 0 || s.xp > 0).map((s) => s.day)
  return {
    lessons,
    knownWords: knownWordsByLevel(cards)[3],
    longestStreak: computeStreak(days, dayKey()).longest,
    mockCount: tests.length,
    bestMock: tests.reduce((a, t) => Math.max(a, examPercent(t)), 0),
    totalXp: sessions.reduce((a, s) => a + s.xp, 0),
    grammarMastered: grammar.filter((g) => g.mastered).length,
    charsWritten: new Set(writes.filter((w) => w.correct && w.sourceId.startsWith('writechar:')).map((w) => w.sourceId)).size,
  }
}

export const useBadgeContext = () => useLiveQuery(loadBadgeContext, [])

// xếp hàng để hai lần chạy liền nhau không báo trùng
let queue: Promise<void> = Promise.resolve()

/** Báo (toast) khi có huy hiệu mới. Lần đầu chạy chỉ ghi nhận, không báo dồn. */
export function useBadgeWatcher() {
  const ctx = useBadgeContext()
  const toast = useUi((s) => s.toast)
  useEffect(() => {
    if (!ctx) return
    const ids = earnedBadges(ctx).map((b) => b.id)
    queue = queue.then(async () => {
      const seen = await getMeta<string[]>('badgesSeen')
      const fresh = seen ? ids.filter((id) => !seen.includes(id)) : []
      if (!seen || fresh.length) await setMeta('badgesSeen', [...new Set([...(seen ?? []), ...ids])])
      for (const id of fresh) {
        const b = BADGES.find((x) => x.id === id)!
        toast(vi.badges.earned(b.icon, b.title), 'success')
      }
    })
  }, [ctx, toast])
}
