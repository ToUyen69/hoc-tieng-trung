import { describe, expect, it } from 'vitest'
import type { Word } from '../data/types'
import { numberedToMarked, searchWords, scoreWord } from './search'

const w = (id: string, hanzi: string, pinyin: string, meaningVi: string, hanViet: string[], level: 1 | 2 | 3 = 1, i = 1): Word => ({
  id, hanzi, pinyin, meaningVi, hanViet, level, syllabusIndex: i, alsoLevels: [], pos: [], meaningEn: null, examples: [], lessonId: null,
})
const words = [
  w('xuexi', '学习', 'xuéxí', 'học, học tập', ['học', 'tập'], 1, 5),
  w('xuesheng', '学生', 'xuésheng', 'học sinh', ['học', 'sinh'], 1, 4),
  w('xue', '学', 'xué', 'học', ['học'], 1, 3),
  w('xie', '写', 'xiě', 'viết', ['tả'], 1, 9),
  w('nv', '女', 'nǚ', 'nữ, con gái', ['nữ'], 1, 7),
  w('xuexiao', '学校', 'xuéxiào', 'trường học', ['học', 'hiệu'], 1, 6),
]

describe('tra cứu từ', () => {
  it('đổi pinyin số sang dấu', () => {
    expect(numberedToMarked('xue2')).toBe('xué')
    expect(numberedToMarked('xue2 xi2')).toBe('xuéxí')
    expect(numberedToMarked('nv3')).toBe('nǚ')
    expect(numberedToMarked('xue')).toBeNull()
  })
  it('gõ số phân biệt thanh: xue2 không khớp xie3', () => {
    expect(searchWords(words, 'xue2').map((x) => x.id)).toEqual(['xue', 'xuesheng', 'xuexi', 'xuexiao'])
    expect(searchWords(words, 'xie3').map((x) => x.id)).toEqual(['xie'])
    expect(searchWords(words, 'nv3').map((x) => x.id)).toEqual(['nv'])
  })
  it('chữ Hán, pinyin không dấu, nghĩa, Hán Việt', () => {
    expect(searchWords(words, '学')[0].id).toBe('xue')
    expect(searchWords(words, 'xuexi')[0].id).toBe('xuexi')
    expect(searchWords(words, 'học')[0].id).toBe('xue')
    expect(searchWords(words, 'hoc sinh')[0].id).toBe('xuesheng')
    expect(searchWords(words, 'ta').map((x) => x.id)).toContain('xie')
    expect(scoreWord(words[0], 'ăn')).toBe(0)
  })
})
