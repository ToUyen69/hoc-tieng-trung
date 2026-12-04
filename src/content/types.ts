import type { Skill } from '../db/types.ts'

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

/** Một đoạn trong câu: từ (kèm pinyin, Hán Việt, nghĩa để chạm tra) hoặc dấu câu */
export interface Token {
  t: string
  p?: string
  h?: string
  m?: string
  /** id từ trong danh sách HSK (mở trang chi tiết) */
  w?: string
}

/** Câu tiếng Trung đã tách từ sẵn (do scripts/build-lessons.ts tạo) */
export interface Sentence {
  zh: string
  pinyin: string
  vi: string
  tokens: Token[]
}

export interface CharInfo {
  char: string
  pinyin: string
  hanViet: string
  strokeCount: number
  radical: string | null
  decomposition: string | null
  meaningEn: string | null
}

export interface WordCard {
  id: string
  hanzi: string
  pinyin: string
  pos: string[]
  meaningVi: string
  hanViet: string[]
  hanVietNote?: 'familiar' | 'trap'
  hanVietExplain?: string
  examples: Sentence[]
  chars: CharInfo[]
}

/** Thẻ từ mới: chữ to, pinyin, Hán Việt, nghĩa, ví dụ, phân tích chữ, nét, nghe rồi nhắc lại */
export interface WordItem {
  kind: 'word'
  word: WordCard
}

export interface GrammarRow {
  structure: string
  meaning: string
  example: Sentence
}

export interface GrammarPoint {
  /** Ví dụ "g1-24" */
  id: string
  level: 1 | 2 | 3
  /** Số thứ tự trong đề cương */
  no: number
  /** Nhóm theo đề cương, đã dịch: "Từ loại › Trợ từ" */
  category: string
  title: string
  summary: string
  /** Phần đề cương chính thức (tiếng Trung, nguyên văn) */
  official: { item: string; examples: string[] }
  table: GrammarRow[]
  explain: string[]
  compare?: string
  mistakes: { wrong: string; right: string; why: string }[]
  exercises: ChoiceItem[]
  lessonId: string | null
}

export interface GrammarItem {
  kind: 'grammar'
  point: GrammarPoint
}

export interface DialogueLine extends Sentence {
  speaker: string
}

/** Hội thoại hoặc bài đọc ngắn: bật/tắt pinyin, Hán Việt, bản dịch; chạm từ để tra; nhập vai */
export interface DialogueItem {
  kind: 'dialogue'
  title: string
  scene?: string
  lines: DialogueLine[]
}

export type LessonItem = InfoItem | ChoiceItem | InputItem | StrokeItem | SpeakItem | WordItem | GrammarItem | DialogueItem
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
  /** Nội dung do AI soạn (gắn nhãn trên giao diện) */
  aiWritten?: boolean
  /** Từ mới của bài (id) */
  words?: string[]
  /** Điểm ngữ pháp của bài (id) */
  grammar?: string[]
  steps: LessonStep[]
}

/** Thông tin tóm tắt để hiện lộ trình mà không cần tải cả bài */
export type LessonMeta = Pick<Lesson, 'id' | 'stage' | 'order' | 'title' | 'desc' | 'minutes' | 'words' | 'grammar'>

/** Truyện đọc phân cấp (scripts/build-stories.ts tạo ra public/data/stories-hsk{n}.json) */
export interface StoryQuestion {
  zh: string
  pinyin: string
  vi: string
  options: string[]
  answer: number
}

export interface Story {
  id: string
  level: number
  no: number
  emoji: string
  title: string
  titleVi: string
  titleSentence: Sentence
  paragraphs: Sentence[][]
  questions: StoryQuestion[]
  charCount: number
  afterLesson: number | null
  aiWritten: true
}
