// Kiểm tra dữ liệu do scripts/build-data.ts tạo ra (tiêu chí Mốc 2)
import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Char, DataIndex, Word } from './types'
import { matchWord } from '../features/words/WordListPage'

const read = <T>(f: string): T => JSON.parse(readFileSync(`public/data/${f}`, 'utf8')) as T
const byLevel = [1, 2, 3].map((l) => read<Word[]>(`words-hsk${l}.json`))
const words = byLevel.flat()
const chars = read<Char[]>('chars.json')

describe('dữ liệu từ vựng HSK 3.0', () => {
  it('đúng 300 / 500 / 1000 từ cộng dồn', () => {
    expect(byLevel.map((l) => l.length)).toEqual([300, 200, 500])
    const idx = read<DataIndex>('index.json')
    expect(idx.counts.cumulative).toEqual({ 1: 300, 2: 500, 3: 1000 })
  })

  it('100% từ có pinyin, nghĩa Việt và Hán Việt cho từng chữ', () => {
    for (const w of words) {
      expect(w.pinyin, w.id).toMatch(/\S/)
      expect(w.meaningVi, w.id).toMatch(/\S/)
      expect(w.hanViet.length, w.id).toBe([...w.hanzi].length)
      expect(w.hanViet.every((x) => x.length > 0), w.id).toBe(true)
    }
  })

  it('id không trùng, số thứ tự đề cương liên tục 1..1000', () => {
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length)
    expect(words.map((w) => w.syllabusIndex).sort((a, b) => a - b)).toEqual(Array.from({ length: 1000 }, (_, i) => i + 1))
  })

  it('từ "bẫy Hán Việt" đều có lời giải thích', () => {
    const traps = words.filter((w) => w.hanVietNote === 'trap')
    expect(traps.length).toBeGreaterThan(10)
    for (const w of traps) expect(w.hanVietExplain, w.id).toMatch(/\S/)
  })
})

describe('dữ liệu chữ Hán', () => {
  it('655 chữ nhận biết, 250 chữ viết tay (100 ở HSK 2, 150 ở HSK 3)', () => {
    expect(chars.length).toBe(655)
    expect(chars.filter((c) => c.writeLevel === 2).length).toBe(100)
    expect(chars.filter((c) => c.writeLevel === 3).length).toBe(150)
  })

  it('mọi chữ có Hán Việt, số nét và file thứ tự nét', () => {
    for (const c of chars) {
      expect(c.hanViet.length, c.char).toBeGreaterThan(0)
      expect(c.strokeCount, c.char).toBeGreaterThan(0)
      const hex = c.char.codePointAt(0)!.toString(16)
      expect(existsSync(`public/data/strokes/${hex}.json`), c.char).toBe(true)
    }
  })

  it('mọi chữ trong từ vựng đều có trong danh sách chữ', () => {
    const set = new Set(chars.map((c) => c.char))
    const missing = [...new Set(words.flatMap((w) => [...w.hanzi]))].filter((c) => !set.has(c))
    expect(missing).toEqual([])
  })
})

describe('lọc từ', () => {
  const xuexi = words.find((w) => w.hanzi === '学习')!
  it('khớp chữ Hán, pinyin không dấu, nghĩa và Hán Việt không dấu', () => {
    expect(matchWord(xuexi, '学')).toBe(true)
    expect(matchWord(xuexi, 'xuexi')).toBe(true)
    expect(matchWord(xuexi, 'học')).toBe(true)
    expect(matchWord(xuexi, 'hoc tap')).toBe(true)
    expect(matchWord(xuexi, 'ăn')).toBe(false)
  })
})
