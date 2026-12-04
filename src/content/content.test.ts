// Kiểm tra nội dung mọi bài học (Nhập môn + HSK). Kiểm tra sâu hơn cho HSK: npm run validate-content
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { listLessons } from './index'
import { isGraded, type Lesson, type LessonItem } from './types'
import { isSyllableKey, samePinyin, splitPinyin } from '../lib/pinyin'

const syllables = JSON.parse(readFileSync('public/data/syllables.json', 'utf8')) as Record<string, string>
const readDir = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Lesson)
const lessons: Lesson[] = [...readDir('src/content/intro'), ...readDir('src/content/hsk1/lessons')]

function soundsOf(it: LessonItem): string[] {
  const out: string[] = []
  if (it.kind === 'info') {
    if (it.audio) out.push(it.audio)
    for (const c of it.chips ?? []) out.push(c.audio)
  } else if (it.kind === 'choice' || it.kind === 'input') {
    if (it.audio) out.push(it.audio)
  } else if (it.kind === 'speak') out.push(it.audio)
  else if (it.kind === 'grammar') for (const q of it.point.exercises) if (q.audio) out.push(q.audio)
  return out
}

describe('bài học', () => {
  it('Nhập môn có 9 bài, HSK 1 có 20 bài, id không trùng, lộ trình khớp file', () => {
    expect(listLessons(0).map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(listLessons(1).map((l) => l.order)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(listLessons().map((l) => l.id).sort()).toEqual(lessons.map((l) => l.id).sort())
  })

  it('bài HSK 1 có đủ 7 bước theo thứ tự, 15 từ mới, tổng 300 từ không trùng', () => {
    const hsk = lessons.filter((l) => l.stage === 1)
    const all: string[] = []
    for (const l of hsk) {
      expect(l.steps.map((s) => s.kind), l.id).toEqual(['review', 'words', 'grammar', 'dialogue', 'practice', 'test', 'summary'])
      const words = l.steps[1].items.filter((i) => i.kind === 'word')
      expect(words.length, l.id).toBe(15)
      for (const w of words) if (w.kind === 'word') {
        expect(w.word.examples.length, w.word.hanzi).toBeGreaterThanOrEqual(2)
        all.push(w.word.id)
      }
    }
    expect(all.length).toBe(300)
    expect(new Set(all).size).toBe(300)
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
