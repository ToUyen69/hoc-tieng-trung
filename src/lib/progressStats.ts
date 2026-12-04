// Số liệu cho trang Tiến độ: hàm thuần (dễ kiểm thử), dữ liệu truyền vào từ IndexedDB + public/data.
import type { GrammarProgress, MockTestResult, Skill, SkillStat, SrsCard, StudySession } from '../db/types'
import { CUMULATIVE_WORDS, isKnown } from './srs'
import { addDays, DAY, dayKey } from './date'

export type Level = 1 | 2 | 3
export const LEVEL_LIST: Level[] = [1, 2, 3]
export const SKILLS: Skill[] = ['listening', 'speaking', 'reading', 'writing']

/** Số điểm ngữ pháp từng cấp (đề cương 2025) và cộng dồn */
export const GRAMMAR_PER_LEVEL: Record<Level, number> = { 1: 70, 2: 78, 3: 96 }
export const CUMULATIVE_GRAMMAR: Record<Level, number> = { 1: 70, 2: 148, 3: 244 }
/** Tổng chữ phải nhận biết / viết tay ở HSK 1–3 */
export const CHARS_RECOGNIZE_TOTAL = 655
export const CHARS_WRITE_TOTAL = 250

/** Trọng số mức sẵn sàng (hiện công thức ngay trên trang) */
export const READINESS_WEIGHTS = { words: 0.4, grammar: 0.2, exam: 0.4 }

/** Cấp HSK suy ra từ mã: "hsk2-..." hoặc "g2-..." */
export function levelOfId(id: string): Level | null {
  const m = /^(?:hsk|g)([123])-/.exec(id)
  return m ? (Number(m[1]) as Level) : null
}

export const examPercent = (r: Pick<MockTestResult, 'sectionScores'>) => {
  const s = Object.values(r.sectionScores)
  const c = s.reduce((a, x) => a + (x?.correct ?? 0), 0)
  const n = s.reduce((a, x) => a + (x?.total ?? 0), 0)
  return n ? Math.round((c / n) * 100) : 0
}

/** Số từ đã thuộc (thẻ nhận biết ổn định ≥ 21 ngày), cộng dồn theo cấp */
export function knownWordsByLevel(cards: SrsCard[]): Record<Level, number> {
  const per: Record<Level, number> = { 1: 0, 2: 0, 3: 0 }
  for (const c of cards) {
    if (c.dimension !== 'recognize' || !isKnown(c)) continue
    const l = levelOfId(c.itemId)
    if (l) per[l]++
  }
  return { 1: per[1], 2: per[1] + per[2], 3: per[1] + per[2] + per[3] }
}

export function grammarMasteredByLevel(grammar: Pick<GrammarProgress, 'grammarId' | 'mastered'>[]): Record<Level, number> {
  const per: Record<Level, number> = { 1: 0, 2: 0, 3: 0 }
  for (const g of grammar) {
    const l = levelOfId(g.grammarId)
    if (g.mastered && l) per[l]++
  }
  return { 1: per[1], 2: per[1] + per[2], 3: per[1] + per[2] + per[3] }
}

/**
 * Chữ nhận biết: chữ trong các từ có thẻ nhận biết đã qua giai đoạn học (trạng thái Ôn tập).
 * Chữ viết được: chữ viết đúng khi che mẫu (luyện viết) hoặc nằm trong từ có thẻ viết đã thuộc.
 */
export function charCounts(
  cards: SrsCard[],
  wordHanzi: Map<string, string>,
  chars: { char: string; writeLevel: number | null }[],
  stats: Pick<SkillStat, 'sourceId' | 'correct'>[],
): { recognized: number; written: number } {
  const all = new Set(chars.map((c) => c.char))
  const writable = new Set(chars.filter((c) => c.writeLevel != null).map((c) => c.char))
  const rec = new Set<string>()
  const wrote = new Set<string>()
  for (const c of cards) {
    const hz = wordHanzi.get(c.itemId)
    if (!hz) continue
    if (c.dimension === 'recognize' && c.state === 2) for (const ch of hz) if (all.has(ch)) rec.add(ch)
    if (c.dimension === 'write' && isKnown(c)) for (const ch of hz) if (writable.has(ch)) wrote.add(ch)
  }
  for (const s of stats) {
    if (!s.correct || !s.sourceId.startsWith('writechar:')) continue
    const ch = s.sourceId.slice('writechar:'.length)
    if (writable.has(ch)) wrote.add(ch)
  }
  return { recognized: rec.size, written: wrote.size }
}

/** Độ chính xác từng kỹ năng trong n ngày gần nhất */
export function skillAccuracy(stats: Pick<SkillStat, 'skill' | 'correct' | 'at'>[], now = Date.now(), days = 30): Record<Skill, { correct: number; total: number }> {
  const out = Object.fromEntries(SKILLS.map((s) => [s, { correct: 0, total: 0 }])) as Record<Skill, { correct: number; total: number }>
  const from = now - days * DAY
  for (const s of stats) {
    if (s.at < from) continue
    out[s.skill].total++
    if (s.correct) out[s.skill].correct++
  }
  return out
}

/** Số phút học mỗi ngày cho lịch nhiệt: `weeks` cột, mỗi cột thứ Hai → Chủ nhật, cột cuối chứa hôm nay */
export function heatmap(sessions: Pick<StudySession, 'day' | 'minutes'>[], today: string, weeks = 18): { day: string; minutes: number; future: boolean }[][] {
  const byDay = new Map<string, number>()
  for (const s of sessions) byDay.set(s.day, (byDay.get(s.day) ?? 0) + s.minutes)
  const [y, m, d] = today.split('-').map(Number)
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7 // 0 = thứ Hai
  const start = addDays(today, -dow - (weeks - 1) * 7)
  const cols: { day: string; minutes: number; future: boolean }[][] = []
  for (let w = 0; w < weeks; w++) {
    const col = []
    for (let i = 0; i < 7; i++) {
      const day = addDays(start, w * 7 + i)
      col.push({ day, minutes: byDay.get(day) ?? 0, future: day > today })
    }
    cols.push(col)
  }
  return cols
}

/** Bậc màu lịch nhiệt (0–4) so với mục tiêu phút mỗi ngày */
export function heatLevel(minutes: number, goal: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0
  const r = minutes / Math.max(1, goal)
  return r < 0.5 ? 1 : r < 1 ? 2 : r < 1.5 ? 3 : 4
}

export interface Readiness {
  level: Level
  words: number // 0..1
  grammar: number
  exam: number | null // điểm đề thi thử gần nhất của cấp này (0..1)
  score: number // 0..100
}

/** Mức sẵn sàng = 40% từ đã thuộc + 20% ngữ pháp nắm vững + 40% điểm đề thi thử gần nhất (cấp đó) */
export function readiness(level: Level, known: Record<Level, number>, grammar: Record<Level, number>, tests: MockTestResult[]): Readiness {
  const words = Math.min(1, known[level] / CUMULATIVE_WORDS[level])
  const g = Math.min(1, grammar[level] / CUMULATIVE_GRAMMAR[level])
  const latest = tests.filter((t) => t.level === level).sort((a, b) => b.takenAt - a.takenAt)[0]
  const exam = latest ? examPercent(latest) / 100 : null
  const w = READINESS_WEIGHTS
  return { level, words, grammar: g, exam, score: Math.round(100 * (w.words * words + w.grammar * g + w.exam * (exam ?? 0))) }
}

/** Tổng phút theo ngày trong n ngày gần nhất (cho biểu đồ nhỏ) */
export function minutesLastDays(sessions: Pick<StudySession, 'day' | 'minutes'>[], now = Date.now(), days = 7): { day: string; minutes: number }[] {
  const today = dayKey(now)
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - days + 1)
    return { day, minutes: sessions.filter((s) => s.day === day).reduce((a, s) => a + s.minutes, 0) }
  })
}
