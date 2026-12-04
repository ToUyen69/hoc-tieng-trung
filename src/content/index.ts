import type { Lesson } from './types'

// Mỗi bài là một file JSON. Giai đoạn Nhập môn nhỏ nên nạp sẵn; các cấp HSK sẽ tải khi cần (Mốc 4).
const modules = import.meta.glob<{ default: Lesson }>('./intro/*.json', { eager: true })
const lessons: Lesson[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.stage - b.stage || a.order - b.order)

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}

export function listLessons(stage?: number): Lesson[] {
  return stage == null ? lessons : lessons.filter((l) => l.stage === stage)
}

export const FIRST_LESSON_ID = 'nhap-mon-1'
