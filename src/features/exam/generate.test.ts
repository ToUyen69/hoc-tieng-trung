import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { HskLevel } from '../../data/types'
import { buildExam, EXAMS_PER_LEVEL, isCorrect, scoreExam, sectionCounts, splitSyllables, type ExamData } from './generate'

const read = <T,>(f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8')) as T
const chars = read<{ char: string; writeLevel: number | null }[]>('chars.json')
const words = [1, 2, 3].flatMap((l) => read<ExamData['words']>(`words-hsk${l}.json`))

function dataFor(level: HskLevel): ExamData {
  return {
    sentences: read(`sentences-hsk${level}.json`),
    stories: read(`stories-hsk${level}.json`),
    words: words.filter((w) => w.level <= level),
    writeChars: new Set(chars.filter((c) => c.writeLevel != null && c.writeLevel <= level).map((c) => c.char)),
  }
}

describe('đề thi thử', () => {
  for (const level of [1, 2, 3] as HskLevel[]) {
    const data = dataFor(level)
    it(`HSK ${level}: ${EXAMS_PER_LEVEL} đề, đúng số câu từng phần, đáp án hợp lệ`, () => {
      const ids = new Set<string>()
      for (let no = 1; no <= EXAMS_PER_LEVEL; no++) {
        const exam = buildExam(level, no, data)
        ids.add(exam.id)
        const counts = Object.fromEntries(exam.sections.map((s) => [s.skill, s.questions.length]))
        expect(counts, exam.id).toEqual(sectionCounts(level))
        const qids = exam.sections.flatMap((s) => s.questions.map((q) => q.id))
        expect(new Set(qids).size).toBe(qids.length)
        for (const q of exam.sections.flatMap((s) => s.questions)) {
          expect(q.explain, q.id).toMatch(/\S/)
          if (q.kind === 'choice') {
            expect(q.answer, q.id).toBeGreaterThanOrEqual(0)
            expect(q.answer, q.id).toBeLessThan(q.options.length)
            expect(new Set(q.options).size, `${exam.id} ${q.id}: ${q.options}`).toBe(q.options.length)
            expect(q.options.length, q.id).toBeGreaterThanOrEqual(2)
            if (q.skill === 'listening') expect(q.audio, q.id).toBeTruthy()
            expect(isCorrect(q, q.answer)).toBe(true)
          }
          if (q.kind === 'order') {
            expect(q.pieces.slice().sort().join(''), q.id).toBe([...q.pieces].sort().join(''))
            expect(q.pieces.join('').length).toBe(q.answer.length)
            expect(q.pieces.join(''), q.id).not.toBe(q.answer)
          }
          if (q.kind === 'hanzi') {
            expect(data.writeChars.has(q.answer), q.id).toBe(true)
            expect(q.prompt).toContain(`（${q.pinyin}）`)
            expect(q.pinyin).not.toBe('')
          }
        }
      }
      expect(ids.size).toBe(EXAMS_PER_LEVEL)
    })

    it(`HSK ${level}: cùng số đề thì ra cùng đề, các đề khác nhau`, () => {
      const a = buildExam(level, 1, data)
      expect(buildExam(level, 1, data)).toEqual(a)
      const b = buildExam(level, 2, data)
      const first = (e: typeof a) => e.sections[0].questions.map((q) => ('audio' in q ? q.audio : q.id)).join('|')
      expect(first(a)).not.toBe(first(b))
    })
  }

  it('chấm điểm theo từng phần', () => {
    const exam = buildExam(1, 1, dataFor(1))
    const answers = Object.fromEntries(exam.sections[0].questions.map((q) => [q.id, q.kind === 'choice' ? q.answer : null]))
    const s = scoreExam(exam, answers)
    expect(s.sections.listening).toEqual({ correct: 20, total: 20 })
    expect(s.sections.reading?.correct).toBe(0)
    expect(s.wrong.length).toBe(20)
  })

  it('tách pinyin thành âm tiết', () => {
    expect(splitSyllables('xuéxiào', 2)).toEqual(['xué', 'xiào'])
    expect(splitSyllables('píngguǒ', 2)).toEqual(['píng', 'guǒ'])
    expect(splitSyllables('Tiān’ānmén', 3)).toEqual(['Tiān', 'ān', 'mén'])
    expect(splitSyllables('nǚ’ér', 2)).toEqual(['nǚ', 'ér'])
  })
})
