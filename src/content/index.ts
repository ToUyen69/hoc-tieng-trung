import type { Lesson, LessonMeta } from './types'

// Giai đoạn Nhập môn nhỏ nên nạp sẵn. Bài HSK (do scripts/build-lessons.ts tạo) khá nặng nên chỉ
// tải khi mở bài; lộ trình dùng meta.json. Service worker vẫn cache sẵn mọi file để học offline.
const introModules = import.meta.glob<{ default: Lesson }>('./intro/*.json', { eager: true })
const intro: Lesson[] = Object.values(introModules).map((m) => m.default)
const hskMetas = import.meta.glob<{ default: LessonMeta[] }>('./hsk*/meta.json', { eager: true })
const hskLoaders = import.meta.glob<{ default: Lesson }>('./hsk*/lessons/*.json')

const metas: LessonMeta[] = [
  ...intro.map(({ id, stage, order, title, desc, minutes }) => ({ id, stage, order, title, desc, minutes })),
  ...Object.values(hskMetas).flatMap((m) => m.default),
].sort((a, b) => a.stage - b.stage || a.order - b.order)

export function getLessonMeta(id: string): LessonMeta | undefined {
  return metas.find((l) => l.id === id)
}

export function listLessons(stage?: number): LessonMeta[] {
  return stage == null ? metas : metas.filter((l) => l.stage === stage)
}

const cache = new Map<string, Promise<Lesson | undefined>>()

/** Tải đầy đủ một bài (undefined nếu không có) */
export function loadLesson(id: string): Promise<Lesson | undefined> {
  const hit = intro.find((l) => l.id === id)
  if (hit) return Promise.resolve(hit)
  let p = cache.get(id)
  if (!p) {
    const key = Object.keys(hskLoaders).find((k) => k.endsWith(`/${id}.json`))
    p = key ? hskLoaders[key]().then((m) => m.default) : Promise.resolve(undefined)
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return p
}

export const FIRST_LESSON_ID = 'nhap-mon-1'
