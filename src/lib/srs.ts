// Lịch ôn tập ngắt quãng FSRS (thư viện ts-fsrs). Chỉ tính toán, không đụng IndexedDB.
import { createEmptyCard, fsrs, generatorParameters, State, type Card, type Grade } from 'ts-fsrs'
import type { CardDimension, SrsCard } from '../db/types'
import { DAY, dayKey, MINUTE } from './date'

export type Rating = 1 | 2 | 3 | 4 // Quên / Khó / Được / Dễ
export const RATINGS: Rating[] = [1, 2, 3, 4]

/** Không làm nhiễu (fuzz) để lịch dễ đoán và dễ kiểm thử */
const scheduler = fsrs(generatorParameters({ enable_fuzz: false, request_retention: 0.9, maximum_interval: 3650 }))

export const cardKey = (itemId: string, dim: CardDimension) => `${itemId}|${dim}`

export function newSrsCard(itemId: string, dimension: CardDimension, now = Date.now()): SrsCard {
  return fromFsrs(itemId, dimension, createEmptyCard(new Date(now)), now)
}

function toFsrs(c: SrsCard): Card {
  return {
    due: new Date(c.due),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsedDays,
    scheduled_days: c.scheduledDays,
    learning_steps: c.learningSteps ?? 0,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as State,
    last_review: c.lastReview != null ? new Date(c.lastReview) : undefined,
  } as Card
}

function fromFsrs(itemId: string, dimension: CardDimension, c: Card, now: number): SrsCard {
  return {
    key: cardKey(itemId, dimension),
    itemId,
    dimension,
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays: (c as { elapsed_days?: number }).elapsed_days ?? 0,
    scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    lastReview: c.last_review ? c.last_review.getTime() : null,
    updatedAt: now,
  }
}

/** Chấm một thẻ, trả về thẻ mới và lịch sử */
export function rateCard(card: SrsCard, rating: Rating, now = Date.now()): { card: SrsCard; elapsedDays: number } {
  const res = scheduler.next(toFsrs(card), new Date(now), rating as Grade)
  const elapsed = card.lastReview != null ? Math.max(0, Math.floor((now - card.lastReview) / DAY)) : 0
  return { card: fromFsrs(card.itemId, card.dimension, res.card, now), elapsedDays: elapsed }
}

/** Thời điểm đến hạn tiếp theo cho từng nút, để ghi lên nút bấm */
export function previewDue(card: SrsCard, now = Date.now()): Record<Rating, number> {
  const out = {} as Record<Rating, number>
  for (const r of RATINGS) out[r] = rateCard(card, r, now).card.due
  return out
}

export const isNew = (c: SrsCard) => c.state === State.New

/** Cuối ngày (giờ máy) của thời điểm now */
export function endOfDay(now = Date.now()): number {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - 1
}

/** Thẻ đã học, đến hạn trong ngày hôm nay (tính theo giờ máy) */
export const isDueToday = (c: SrsCard, now = Date.now()) => !isNew(c) && c.due <= endOfDay(now)

/** Số thẻ đến hạn mỗi ngày trong n ngày tới. Ngày đầu gồm cả thẻ quá hạn. */
export function forecast(cards: SrsCard[], now = Date.now(), days = 7): { day: string; count: number }[] {
  const out: { day: string; count: number }[] = []
  for (let i = 0; i < days; i++) out.push({ day: dayKey(now + i * DAY), count: 0 })
  const first = out[0].day
  for (const c of cards) {
    if (isNew(c)) continue
    const k = c.due <= now ? first : dayKey(c.due)
    const slot = out.find((o) => o.day === k)
    if (slot) slot.count++
  }
  return out
}

/** "1 phút", "10 phút", "3 giờ", "4 ngày", "2 tháng", "1,5 năm" */
export function formatInterval(ms: number): string {
  if (ms < 60 * MINUTE) return `${Math.max(1, Math.round(ms / MINUTE))} phút`
  if (ms < DAY) return `${Math.round(ms / (60 * MINUTE))} giờ`
  const d = Math.round(ms / DAY)
  if (d < 31) return `${d} ngày`
  if (d < 365) return `${Math.round(d / 30)} tháng`
  return `${(d / 365).toFixed(1).replace('.', ',').replace(',0', '')} năm`
}

/** Thẻ được coi là "đã thuộc" khi đã ôn thành công và khoảng nhớ từ 21 ngày */
export const isKnown = (c: SrsCard) => c.state === State.Review && c.stability >= 21

export type WordMemory = 'new' | 'learning' | 'known'

export function wordMemory(cards: SrsCard[] | undefined): WordMemory {
  if (!cards || cards.length === 0) return 'new'
  const rec = cards.find((c) => c.dimension === 'recognize') ?? cards[0]
  return isKnown(rec) ? 'known' : 'learning'
}

/** Số từ tích lũy cần cho từng cấp HSK (đề cương 2025) */
export const CUMULATIVE_WORDS: Record<1 | 2 | 3, number> = { 1: 300, 2: 500, 3: 1000 }

export type StudyPlan =
  | { kind: 'noDate' }
  | { kind: 'passed' }
  | { kind: 'plan'; remaining: number; days: number; perDay: number; behind: boolean }

/** Tính số từ mới cần học mỗi ngày để kịp ngày thi */
export function computePlan(opts: { examDate: string | null; today: string; target: 1 | 2 | 3; started: number; newPerDay: number }): StudyPlan {
  if (!opts.examDate) return { kind: 'noDate' }
  const [y1, m1, d1] = opts.today.split('-').map(Number)
  const [y2, m2, d2] = opts.examDate.split('-').map(Number)
  const days = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY)
  if (days <= 0) return { kind: 'passed' }
  const remaining = Math.max(0, CUMULATIVE_WORDS[opts.target] - opts.started)
  // chừa 20% thời gian cuối để ôn và thi thử
  const studyDays = Math.max(1, Math.floor(days * 0.8))
  const perDay = Math.ceil(remaining / studyDays)
  return { kind: 'plan', remaining, days, perDay, behind: perDay > opts.newPerDay }
}
