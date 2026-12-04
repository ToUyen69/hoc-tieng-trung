// Tìm từ theo chữ Hán, pinyin (có dấu, không dấu, hoặc gõ số như xue2), nghĩa tiếng Việt, âm Hán Việt
import type { Word } from '../data/types'
import { toMarked } from './pinyin'

/** Bỏ dấu để "xuexi" khớp "xuéxí", "hoc" khớp "học" */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/ü/g, 'v')
    .toLowerCase()

const squash = (s: string) => s.replace(/[\s'·,.!?，。]/g, '')

/** "xue2 xi2" / "xue2xi2" → "xuéxí"; không có số thì trả về null */
export function numberedToMarked(q: string): string | null {
  if (!/[a-zü:v]+[1-5]/i.test(q)) return null
  return squash(q.toLowerCase()).replace(/([a-zü:v]+?)([1-5])/g, (_, base: string, tone: string) => toMarked(base + tone))
}

const hasHan = (s: string) => /\p{Script=Han}/u.test(s)

/** Điểm khớp (0 = không khớp). Càng cao càng sát. */
export function scoreWord(w: Word, query: string): number {
  const q = query.trim()
  if (!q) return 1
  if (hasHan(q)) {
    if (w.hanzi === q) return 100
    if (w.hanzi.startsWith(q)) return 80
    return w.hanzi.includes(q) ? 60 : 0
  }
  const py = squash(w.pinyin.toLowerCase().normalize('NFC'))
  const marked = numberedToMarked(q)
  if (marked) {
    if (py === marked) return 95
    if (py.startsWith(marked)) return 75
    return py.includes(marked) ? 50 : 0
  }
  const f = squash(fold(q))
  const pyFold = fold(py)
  const hv = fold(w.hanViet.join(''))
  const meaning = fold(w.meaningVi)
  const qWords = fold(q).trim()
  if (pyFold === f) return 90
  if (hv === f) return 85
  if (meaning.split(/[;,(]/).some((m) => m.trim() === qWords)) return 82
  if (pyFold.startsWith(f)) return 70
  if (hv.startsWith(f)) return 65
  if (new RegExp(`(^|[\\s;,(])${qWords.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(meaning)) return 55
  if (pyFold.includes(f)) return 40
  if (squash(meaning).includes(f)) return 30
  if (hv.includes(f)) return 25
  return 0
}

export const matchWord = (w: Word, q: string) => scoreWord(w, q) > 0

/** Kết quả tìm, sắp theo độ khớp rồi theo cấp và thứ tự đề cương */
export function searchWords(words: Word[], q: string, limit = Infinity): Word[] {
  return words
    .map((w) => ({ w, s: scoreWord(w, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.w.level - b.w.level || a.w.syllabusIndex - b.w.syllabusIndex)
    .slice(0, limit)
    .map((x) => x.w)
}

/** So khớp văn bản tự do (tiêu đề bài, điểm ngữ pháp) */
export function matchText(text: string, q: string): boolean {
  const t = q.trim()
  if (!t) return false
  return text.includes(t) || fold(text).includes(fold(t))
}
