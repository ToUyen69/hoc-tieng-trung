import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MINIMAL_PAIRS, PICTURE_SENTENCES } from './listening'

const syllables = JSON.parse(readFileSync('public/data/syllables.json', 'utf8')) as Record<string, string>
const hsk1 = JSON.parse(readFileSync('public/data/words-hsk1.json', 'utf8')) as { hanzi: string }[]
const stories = JSON.parse(readFileSync('public/data/stories-hsk1.json', 'utf8')) as { id: string; questions: unknown[] }[]

describe('nội dung luyện nghe', () => {
  it('mỗi nhóm cặp âm có ít nhất 3 cặp đọc được', () => {
    for (const [g, pairs] of Object.entries(MINIMAL_PAIRS)) {
      const ok = pairs.filter(([a, b]) => syllables[a] && syllables[b])
      expect(ok.length, g).toBeGreaterThanOrEqual(3)
      for (const [a, b] of pairs) expect(a, g).not.toBe(b)
    }
  })

  it('câu chọn hình chỉ dùng chữ HSK 1 (trừ tên riêng 北京), hình không trùng', () => {
    const chars = new Set(hsk1.map((w) => w.hanzi).join('') + '北京')
    for (const s of PICTURE_SENTENCES) for (const c of s.zh.replace(/[。，！？]/g, '')) expect(chars.has(c), `${c} trong ${s.zh}`).toBe(true)
    expect(new Set(PICTURE_SENTENCES.map((s) => s.pic)).size).toBe(PICTURE_SENTENCES.length)
  })

  it('HSK 1 có ≥ 15 truyện, mỗi truyện ≥ 2 câu hỏi', () => {
    expect(stories.length).toBeGreaterThanOrEqual(15)
    for (const s of stories) expect(s.questions.length, s.id).toBeGreaterThanOrEqual(2)
  })
})
