// Thẻ ôn tập trong IndexedDB: tạo thẻ, chấm thẻ, lập hàng đợi ôn trong ngày
import { db } from './db'
import type { CardDimension, Skill, SrsCard } from './types'
import { cardKey, endOfDay, isDueToday, isNew, newSrsCard, rateCard, type Rating } from '../lib/srs'
import { dayKey } from '../lib/date'

export const SKILL_OF: Record<CardDimension, Skill> = { recognize: 'reading', listen: 'listening', write: 'writing' }

export interface NewWordCards {
  id: string
  /** Có thêm chiều "nhìn nghĩa viết chữ" (chỉ với từ có chữ phải viết tay) */
  write: boolean
}

/** Tạo thẻ cho các từ (bỏ qua thẻ đã có). Trả về số thẻ mới tạo. */
export async function addWordCards(words: NewWordCards[], now = Date.now()): Promise<number> {
  return db.transaction('rw', db.srsCards, async () => {
    const wanted: SrsCard[] = []
    for (const w of words) {
      const dims: CardDimension[] = ['recognize', 'listen']
      if (w.write) dims.push('write')
      for (const d of dims) wanted.push(newSrsCard(w.id, d, now))
    }
    const existing = new Set((await db.srsCards.bulkGet(wanted.map((c) => c.key))).filter(Boolean).map((c) => c!.key))
    const fresh = wanted.filter((c) => !existing.has(c.key))
    await db.srsCards.bulkPut(fresh)
    return fresh.length
  })
}

export async function removeWordCards(wordId: string): Promise<void> {
  await db.srsCards.where('itemId').equals(wordId).delete()
}

/** Chấm thẻ: lưu thẻ mới, lịch sử ôn và thống kê kỹ năng trong cùng một giao dịch */
export async function reviewCard(key: string, rating: Rating, now = Date.now()): Promise<SrsCard> {
  return db.transaction('rw', db.srsCards, db.reviewLogs, db.skillStats, async () => {
    const card = await db.srsCards.get(key)
    if (!card) throw new Error(`Không có thẻ ${key}`)
    const { card: next, elapsedDays } = rateCard(card, rating, now)
    await db.srsCards.put(next)
    await db.reviewLogs.add({ cardKey: key, itemId: card.itemId, rating, reviewedAt: now, elapsedDays, state: card.state })
    await db.skillStats.add({ skill: SKILL_OF[card.dimension], correct: rating > 1, sourceId: `srs:${key}`, at: now })
    return next
  })
}

/** Số từ mới (đếm theo từ, không theo thẻ) đã bắt đầu ôn trong hôm nay */
export async function newWordsStartedToday(now = Date.now()): Promise<number> {
  const start = new Date(dayKey(now) + 'T00:00:00').getTime()
  const logs = await db.reviewLogs.where('reviewedAt').between(start, endOfDay(now), true, true).toArray()
  return new Set(logs.filter((l) => l.state === 0).map((l) => l.itemId ?? l.cardKey.split('|')[0])).size
}

export interface ReviewQueue {
  due: SrsCard[]
  fresh: SrsCard[]
  /** Từ mới còn được học hôm nay */
  newLeft: number
}

/**
 * Hàng đợi ôn hôm nay: thẻ đến hạn trước (sắp theo hạn), rồi tới thẻ mới,
 * giới hạn theo số từ mới mỗi ngày trong Cài đặt.
 */
export async function buildQueue(newWordsPerDay: number, now = Date.now()): Promise<ReviewQueue> {
  const all = await db.srsCards.toArray()
  const due = all.filter((c) => isDueToday(c, now)).sort((a, b) => a.due - b.due)
  const newLeft = Math.max(0, newWordsPerDay - (await newWordsStartedToday(now)))
  const newCards = all.filter(isNew).sort((a, b) => a.due - b.due || a.key.localeCompare(b.key))
  // Từ đã bắt đầu học (có thẻ không còn mới): các chiều còn lại đi kèm, không tính vào giới hạn
  const started = new Set(all.filter((c) => !isNew(c)).map((c) => c.itemId))
  const words: string[] = [...new Set(newCards.filter((c) => started.has(c.itemId)).map((c) => c.itemId))]
  let added = 0
  for (const c of newCards) {
    if (added >= newLeft) break
    if (!words.includes(c.itemId)) {
      words.push(c.itemId)
      added++
    }
  }
  // Thứ tự thẻ mới: mọi từ ở chiều "nhận mặt" trước, rồi "nghe", rồi "viết"
  const order: CardDimension[] = ['recognize', 'listen', 'write']
  const fresh = newCards
    .filter((c) => words.includes(c.itemId))
    .sort((a, b) => order.indexOf(a.dimension) - order.indexOf(b.dimension) || words.indexOf(a.itemId) - words.indexOf(b.itemId))
  return { due, fresh, newLeft }
}

export async function countDueToday(now = Date.now()): Promise<number> {
  return db.srsCards.where('due').belowOrEqual(endOfDay(now)).filter((c) => !isNew(c)).count()
}

export const getCard = (itemId: string, dim: CardDimension) => db.srsCards.get(cardKey(itemId, dim))
