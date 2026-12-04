import type { Skill } from '../db/types'

// Kiểu nội dung bài học cho Mốc 1 (bộ máy bài học 7 bước đầy đủ sẽ mở rộng ở Mốc 4)

export interface InfoItem {
  kind: 'info'
  zh?: string
  pinyin?: string
  hanViet?: string
  vi: string
  note?: string
}

export interface ChoiceItem {
  kind: 'choice'
  id: string
  skill: Skill
  prompt: string
  zh?: string
  pinyin?: string
  /** Văn bản đọc bằng TTS khi bấm nghe (mặc định là zh) */
  audio?: string
  options: string[]
  answer: number
  explain: string
}

export type LessonItem = InfoItem | ChoiceItem

export type StepKind = 'review' | 'words' | 'grammar' | 'dialogue' | 'practice' | 'test' | 'summary'

export interface LessonStep {
  kind: StepKind
  title: string
  items: LessonItem[]
}

export interface Lesson {
  id: string
  stage: 0 | 1 | 2 | 3
  order: number
  title: string
  demo?: boolean
  steps: LessonStep[]
}
