import type { Lesson } from './types'
import demo from './intro/demo-chao-hoi.json'

// Mốc 1: chỉ có bài mẫu. Từ Mốc 3–4 bài học sẽ được tải theo cấp khi cần.
const lessons: Lesson[] = [demo as unknown as Lesson]

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}

export function listLessons(stage?: number): Lesson[] {
  return stage == null ? lessons : lessons.filter((l) => l.stage === stage)
}

export const FIRST_LESSON_ID = 'demo-chao-hoi'
