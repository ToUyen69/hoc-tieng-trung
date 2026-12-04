import type { Skill } from '../db/types'

// Kiểu nội dung bài học. Mỗi bài là một file JSON trong src/content/<giai đoạn>/.
//
// "Âm thanh" (audio, chips[].audio) là chữ Hán để TTS đọc, hoặc khóa âm tiết pinyin dạng số
// như "ma3" hay "ni3 hao3" — app sẽ đọc qua chữ có âm mặc định đúng như vậy (public/data/syllables.json).

/** Nút âm thanh nhỏ: bấm để nghe */
export interface SoundChip {
  label: string
  /** Dòng nhỏ dưới nhãn, ví dụ nghĩa hoặc ví dụ dấu tiếng Việt */
  sub?: string
  audio: string
}

export interface InfoItem {
  kind: 'info'
  /** Tiêu đề nhỏ của thẻ */
  title?: string
  zh?: string
  pinyin?: string
  hanViet?: string
  /** Âm thanh cho nút Nghe (mặc định là zh) */
  audio?: string
  vi: string
  /** Gạch đầu dòng giải thích */
  bullets?: string[]
  chips?: SoundChip[]
  table?: { head: string[]; rows: string[][] }
  note?: string
}

export interface ChoiceItem {
  kind: 'choice'
  id: string
  skill: Skill
  prompt: string
  zh?: string
  pinyin?: string
  /** Văn bản hoặc âm tiết đọc khi bấm nghe (mặc định là zh). Có audio mà không có zh = câu nghe */
  audio?: string
  options: string[]
  answer: number
  explain: string
}

/** Gõ đáp án: pinyin (dấu hoặc số), chữ Hán (qua bộ gõ) */
export interface InputItem {
  kind: 'input'
  id: string
  skill: Skill
  mode: 'pinyin' | 'hanzi'
  prompt: string
  zh?: string
  audio?: string
  /** Gợi ý hiện dưới ô nhập */
  hint?: string
  answers: string[]
  explain: string
}

/** Xem thứ tự nét và tập viết theo (hanzi-writer) */
export interface StrokeItem {
  kind: 'stroke'
  char: string
  pinyin?: string
  vi: string
  note?: string
  /** Cho phép viết thử theo nét mờ */
  practice?: boolean
}

/** Nghe mẫu rồi nói theo: ghi âm, nghe lại, xem đồ thị thanh điệu */
export interface SpeakItem {
  kind: 'speak'
  id: string
  zh?: string
  pinyin: string
  audio: string
  vi?: string
  /** Thanh dùng để vẽ hình chuẩn (đã tính biến điệu). Mặc định lấy từ pinyin */
  tones?: number[]
  tip?: string
}

export type LessonItem = InfoItem | ChoiceItem | InputItem | StrokeItem | SpeakItem
export type GradedItem = ChoiceItem | InputItem

export const isGraded = (it: LessonItem | undefined): it is GradedItem => it?.kind === 'choice' || it?.kind === 'input'

export type StepKind = 'learn' | 'listen' | 'speak' | 'review' | 'words' | 'grammar' | 'dialogue' | 'practice' | 'test' | 'summary'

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
  /** Một câu giới thiệu trên lộ trình */
  desc?: string
  /** Số phút ước tính */
  minutes?: number
  /** Tỉ lệ đúng ở bước kiểm tra để "Thành thạo" (mặc định 0,8) */
  passScore?: number
  demo?: boolean
  steps: LessonStep[]
}
