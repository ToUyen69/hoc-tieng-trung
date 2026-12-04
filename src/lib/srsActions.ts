// Nối dữ liệu từ vựng với thẻ ôn tập
import { useLiveQuery } from 'dexie-react-hooks'
import { loadAllWords, loadChars } from '../data/load'
import type { Char, Word } from '../data/types'
import { db } from '../db/db'
import { addWordCards, countDueToday } from '../db/srs'
import type { SrsCard } from '../db/types'
import { isNew } from './srs'

/** Từ có chiều "viết" khi từ ở HSK 2 trở lên và mọi chữ đều nằm trong danh sách viết tay */
export function needsWriting(w: Word, chars: Map<string, Char>): boolean {
  if (w.level < 2) return false
  const cs = [...w.hanzi]
  return cs.length > 0 && cs.every((c) => chars.get(c)?.writeLevel != null && chars.get(c)!.writeLevel! <= w.level)
}

let charMap: Promise<Map<string, Char>> | null = null
const getCharMap = () => (charMap ??= loadChars().then((cs) => new Map(cs.map((c) => [c.char, c]))))

let wordMap: Promise<Map<string, Word>> | null = null
export const getWordMap = () => (wordMap ??= loadAllWords().then((ws) => new Map(ws.map((w) => [w.id, w]))))

/** Thêm các từ (theo id) vào ôn tập. Trả về số thẻ mới. */
export async function addWordsToSrs(ids: string[]): Promise<number> {
  const [words, chars] = await Promise.all([getWordMap(), getCharMap()])
  const list = ids.map((id) => words.get(id)).filter((w): w is Word => !!w)
  return addWordCards(list.map((w) => ({ id: w.id, write: needsWriting(w, chars) })))
}

/** Số thẻ đến hạn hôm nay và số thẻ mới đang chờ (tự cập nhật) */
export function useSrsCounts(): { due: number; fresh: number; total: number } | undefined {
  return useLiveQuery(async () => {
    const all = await db.srsCards.toArray()
    return { due: await countDueToday(), fresh: new Set(all.filter(isNew).map((c) => c.itemId)).size, total: all.length }
  }, [])
}

/** Thẻ của mọi từ, nhóm theo id từ */
export function useCardsByWord(): Map<string, SrsCard[]> | undefined {
  return useLiveQuery(async () => {
    const m = new Map<string, SrsCard[]>()
    for (const c of await db.srsCards.toArray()) {
      const arr = m.get(c.itemId)
      if (arr) arr.push(c)
      else m.set(c.itemId, [c])
    }
    return m
  }, [])
}
