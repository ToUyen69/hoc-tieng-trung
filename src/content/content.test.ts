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
const lessons: Lesson[] = [
  ...readDir('src/content/intro'),
  ...readDir('src/content/hsk1/lessons'),
  ...readDir('src/content/hsk2/lessons'),
  ...readDir('src/content/hsk3/lessons'),
]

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
  it('Nhập môn có 9 bài, HSK 1 / 2 / 3 có 20 / 10 / 20 bài, id không trùng, lộ trình khớp file', () => {
    expect(listLessons(0).map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const [stage, n] of [[1, 20], [2, 10], [3, 20]])
      expect(listLessons(stage).map((l) => l.order)).toEqual(Array.from({ length: n }, (_, i) => i + 1))
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(listLessons().map((l) => l.id).sort()).toEqual(lessons.map((l) => l.id).sort())
  })

  // cấp → [số từ mỗi bài, tổng số từ]; cộng lại 300 + 200 + 500 = 1000 từ
  for (const [stage, perLesson, total] of [[1, 15, 300], [2, 20, 200], [3, 25, 500]])
    it(`bài HSK ${stage} có đủ 7 bước theo thứ tự, ${perLesson} từ mới, tổng ${total} từ không trùng`, () => {
      const hsk = lessons.filter((l) => l.stage === stage)
      const all: string[] = []
      for (const l of hsk) {
        expect(l.steps.map((s) => s.kind), l.id).toEqual(['review', 'words', 'grammar', 'dialogue', 'practice', 'test', 'summary'])
        const words = l.steps[1].items.filter((i) => i.kind === 'word')
        expect(words.length, l.id).toBe(perLesson)
        for (const w of words) if (w.kind === 'word') {
          expect(w.word.examples.length, w.word.hanzi).toBeGreaterThanOrEqual(2)
          all.push(w.word.id)
        }
      }
      expect(all.length).toBe(total)
      expect(new Set(all).size).toBe(total)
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
