// Kiểu dữ liệu từ vựng và chữ Hán, do scripts/build-data.ts tạo ra trong public/data/

export type HskLevel = 1 | 2 | 3

export interface Example {
  zh: string
  pinyin: string
  vi: string
}

export interface Word {
  /** Mã ổn định, ví dụ "hsk1-xuesheng" */
  id: string
  hanzi: string
  pinyin: string
  level: HskLevel
  /** Số thứ tự trong đề cương HSK 2025 */
  syllabusIndex: number
  /** Cấp khác mà mục từ cũng xuất hiện (nghĩa mở rộng ở cấp cao hơn) */
  alsoLevels: number[]
  pos: string[]
  meaningVi: string
  meaningEn: string | null
  /** Âm Hán Việt theo từng chữ */
  hanViet: string[]
  hanVietNote?: 'familiar' | 'trap'
  /** Giải thích (bẫy Hán Việt hoặc mẹo nhớ) */
  hanVietExplain?: string
  examples: Example[]
  /** Gán ở Mốc 4 khi chia bài */
  lessonId: string | null
}

export interface Char {
  char: string
  /** Cấp HSK phải nhận biết */
  level: HskLevel
  /** Cấp bắt đầu phải viết tay (2 hoặc 3), nếu có trong danh sách viết tay */
  writeLevel: 2 | 3 | null
  pinyin: string[]
  hanViet: string[]
  traditional: string | null
  radical: string | null
  decomposition: string | null
  components: string[]
  strokeCount: number
  meaningEn: string | null
  /** id các từ HSK 1–3 có chứa chữ này */
  words: string[]
}

export interface DataIndex {
  builtAt: string
  standard: string
  counts: { words: Record<HskLevel, number>; cumulative: Record<HskLevel, number>; chars: number; writeChars: number }
}
