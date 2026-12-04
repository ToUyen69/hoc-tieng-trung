import { isGraded, type Lesson } from '../../content/types'
import type { LessonProgress } from '../../db/types'
import { answerKey, MASTERY_THRESHOLD } from '../../db/progress'

export const XP_PER_CORRECT = 10

export const passScore = (lesson: Lesson) => lesson.passScore ?? MASTERY_THRESHOLD

/** Điểm bước "Kiểm tra cuối bài" (câu chọn đáp án và câu gõ đáp án) */
export function testScore(lesson: Lesson, progress: LessonProgress | undefined): { correct: number; total: number } {
  const idx = lesson.steps.findIndex((s) => s.kind === 'test')
  if (idx < 0) return { correct: 0, total: 0 }
  let correct = 0
  let total = 0
  lesson.steps[idx].items.forEach((it, i) => {
    if (!isGraded(it)) return
    total++
    if (progress?.answers[answerKey(idx, i)]?.correct) correct++
  })
  return { correct, total }
}
