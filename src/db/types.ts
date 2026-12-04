// Kiểu dữ liệu tiến độ người học, lưu trong IndexedDB.
// Mọi bản ghi tham chiếu nội dung bằng id ổn định (ví dụ "hsk1-xuesheng"), không lưu nội dung.

export type Skill = 'listening' | 'speaking' | 'reading' | 'writing'

export interface Position {
  id: 'current'
  lessonId: string
  lessonTitle: string
  stepIndex: number // bắt đầu từ 0
  stepCount: number
  stepTitle: string
  itemIndex: number // bắt đầu từ 0
  itemCount: number
  updatedAt: number
}

export type LessonStatus = 'notStarted' | 'inProgress' | 'done'

export interface AnswerRecord {
  choice: number | string
  correct: boolean
  at: number
}

export interface LessonProgress {
  lessonId: string
  status: LessonStatus
  mastered: boolean
  bestScore: number | null // 0..1, điểm kiểm tra cuối bài cao nhất
  attempts: number
  /** Đáp án của lần học hiện tại, khóa "bước:câu" */
  answers: Record<string, AnswerRecord>
  startedAt: number
  updatedAt: number
}

export type CardDimension = 'recognize' | 'listen' | 'write'

export interface SrsCard {
  key: string // `${itemId}|${dimension}`
  itemId: string
  dimension: CardDimension
  due: number
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  /** Bước học ngắn hạn (1 phút, 10 phút) của FSRS */
  learningSteps?: number
  reps: number
  lapses: number
  state: number
  lastReview: number | null
  updatedAt: number
}

export interface ReviewLog {
  id?: number
  cardKey: string
  rating: number
  reviewedAt: number
  elapsedDays: number
  /** Trạng thái thẻ trước khi ôn (0 = thẻ mới) */
  state?: number
  itemId?: string
}

export interface GrammarProgress {
  grammarId: string
  learned: boolean
  mastered: boolean
  correct: number
  total: number
  updatedAt: number
}

export interface SkillStat {
  id?: number
  skill: Skill
  correct: boolean
  sourceId: string
  at: number
}

export interface MockTestResult {
  id?: number
  level: 1 | 2 | 3
  testId: string
  takenAt: number
  sectionScores: Partial<Record<Skill, { correct: number; total: number }>>
  wrongItems: string[]
}

export interface NotebookEntry {
  id?: number
  kind: 'word' | 'mistake' | 'note'
  refId: string
  text: string
  createdAt: number
}

export interface ErrorReport {
  id?: number
  contentId: string
  message: string
  createdAt: number
}

export interface StudySession {
  id?: number
  start: number
  end: number
  minutes: number
  xp: number
  day: string // YYYY-MM-DD theo giờ máy
}

export interface MetaEntry {
  key: string
  value: unknown
}

export type ThemeMode = 'system' | 'light' | 'dark'

export interface Settings {
  id: 'user'
  showPinyin: boolean
  showHanViet: boolean
  toneColors: boolean
  theme: ThemeMode
  sound: boolean
  voiceURI: string | null
  rate: 0.6 | 0.8 | 1
  examDate: string | null // YYYY-MM-DD
  /** Cấp HSK định thi */
  targetLevel: 1 | 2 | 3
  dailyMinutes: number
  newWordsPerDay: number
  updatedAt: number
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'user',
  showPinyin: true,
  showHanViet: true,
  toneColors: false,
  theme: 'system',
  sound: true,
  voiceURI: null,
  rate: 1,
  examDate: null,
  targetLevel: 1,
  dailyMinutes: 20,
  newWordsPerDay: 10,
  updatedAt: 0,
}

/** Bản ghi không sao lưu (handle thư mục của File System Access API) */
export interface HandleEntry {
  key: string
  handle: unknown
}
