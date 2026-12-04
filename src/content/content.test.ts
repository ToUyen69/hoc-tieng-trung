// Kiểm tra nội dung bài học (tiền thân của validate-content ở Mốc 4)
import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { listLessons } from './index'
import { isGraded, type LessonItem } from './types'
import { isSyllableKey, samePinyin, splitPinyin } from '../lib/pinyin'

const syllables = JSON.parse(readFileSync('public/data/syllables.json', 'utf8')) as Record<string, string>
const lessons = listLessons()

function soundsOf(it: LessonItem): string[] {
  const out: string[] = []
  if (it.kind === 'info') {
    if (it.audio) out.push(it.audio)
    for (const c of it.chips ?? []) out.push(c.audio)
  } else if (it.kind === 'choice' || it.kind === 'input') {
    if (it.audio) out.push(it.audio)
  } else if (it.kind === 'speak') out.push(it.audio)
  return out
}

describe('giai đoạn Nhập môn', () => {
  it('có 9 bài, thứ tự 1..9, id không trùng', () => {
    const intro = listLessons(0)
    expect(intro.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
  })

  for (const lesson of lessons) {
    describe(lesson.title, () => {
      it('có bước kiểm tra (≥ 8 câu chấm điểm) và tổng kết ở cuối', () => {
        const test = lesson.steps.find((s) => s.kind === 'test')
        expect(test?.items.filter(isGraded).length).toBeGreaterThanOrEqual(8)
        expect(lesson.steps.at(-1)?.kind).toBe('summary')
        for (const s of lesson.steps) if (s.kind !== 'summary') expect(s.items.length, s.title).toBeGreaterThan(0)
      })

      it('mã câu hỏi không trùng, đáp án hợp lệ, có giải thích', () => {
        const ids = lesson.steps.flatMap((s) => s.items).flatMap((it) => ('id' in it ? [it.id] : []))
        expect(new Set(ids).size).toBe(ids.length)
        for (const it of lesson.steps.flatMap((s) => s.items)) {
          if (it.kind === 'choice') {
            expect(it.answer, it.id).toBeGreaterThanOrEqual(0)
            expect(it.answer, it.id).toBeLessThan(it.options.length)
            expect(new Set(it.options).size, `${it.id} có đáp án trùng`).toBe(it.options.length)
            expect(it.options.length, it.id).toBeLessThanOrEqual(4)
          }
          if (it.kind === 'input') {
            expect(it.answers.length, it.id).toBeGreaterThan(0)
            if (it.mode === 'pinyin') for (const a of it.answers) expect(samePinyin(a, a), `${it.id}: ${a}`).toBe(true)
          }
          if (isGraded(it)) expect(it.explain, it.id).toMatch(/\S/)
        }
      })

      it('mọi âm tiết dùng để phát âm đều có chữ đọc mẫu', () => {
        for (const it of lesson.steps.flatMap((s) => s.items))
          for (const snd of soundsOf(it)) {
            const parts = snd.trim().split(/\s+/)
            if (parts.every(isSyllableKey)) for (const p of parts) expect(syllables[p], `${lesson.id}: thiếu âm ${p}`).toBeTruthy()
          }
      })

      it('câu nghe chọn thanh: đáp án khớp âm phát ra', () => {
        for (const it of lesson.steps.flatMap((s) => s.items)) {
          if (it.kind !== 'choice' || !it.audio || !isSyllableKey(it.audio)) continue
          const opt = it.options[it.answer].split(' ')[0]
          expect(splitPinyin(opt)[0], `${it.id}: ${opt} ≠ ${it.audio}`).toBe(it.audio)
        }
      })

      it('câu nói: số thanh vẽ đồ thị khớp số âm tiết', () => {
        for (const it of lesson.steps.flatMap((s) => s.items)) {
          if (it.kind !== 'speak') continue
          const n = splitPinyin(it.pinyin).length
          expect(n, `${it.id}: không tách được pinyin "${it.pinyin}"`).toBeGreaterThan(0)
          if (it.tones) expect(it.tones.length, it.id).toBe(n)
        }
      })

      it('chữ tập viết đều có dữ liệu nét', () => {
        for (const it of lesson.steps.flatMap((s) => s.items))
          if (it.kind === 'stroke') expect(existsSync(`public/data/strokes/${it.char.codePointAt(0)!.toString(16)}.json`), it.char).toBe(true)
      })
    })
  }
})
