// Biên dịch nguồn bài học HSK (data/curated/hsk{n}/*.txt) thành bài 7 bước hoàn chỉnh.
// Dùng chung cho scripts/build-lessons.ts (ghi file) và scripts/validate-content.ts (chỉ kiểm tra).
import { existsSync, readFileSync } from 'node:fs'
import type { Char, Word } from '../../src/data/types.ts'
import type {
  ChoiceItem,
  DialogueItem,
  GrammarPoint,
  InputItem,
  Lesson,
  LessonItem,
  LessonMeta,
  LessonStep,
  Sentence,
  SpeakItem,
  StrokeItem,
  WordCard,
} from '../../src/content/types.ts'
import { toMarked } from '../../src/lib/pinyin.ts'
import { TextTool, shortMeaning, syllablesMarked, type Seg } from './text.ts'

export interface Issue {
  where: string
  msg: string
}

export interface BankSentence extends Sentence {
  lessonId: string
  level: number
}

export interface BuildResult {
  lessons: Lesson[]
  meta: LessonMeta[]
  grammar: GrammarPoint[]
  /** id từ → câu ví dụ, bài */
  wordInfo: Map<string, { lessonId: string; examples: Sentence[] }>
  /** Ngân hàng câu (ví dụ + hội thoại) cho khu luyện kỹ năng */
  sentences: BankSentence[]
  errors: Issue[]
  warnings: Issue[]
}

// ---------- Đọc nguồn ----------

interface SrcLine {
  key: string
  val: string
  line: number
}
interface SrcBlock {
  no: number
  head: string
  line: number
  lines: SrcLine[]
}

/** Định dạng nguồn: "@số tiêu đề | mô tả" mở một khối; mỗi dòng sau "Khóa: nội dung"; "#" là chú thích */
function parseBlocks(text: string): SrcBlock[] {
  const blocks: SrcBlock[] = []
  text.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    const head = line.match(/^@(\d+)\s+(.*)$/)
    if (head) {
      blocks.push({ no: Number(head[1]), head: head[2].trim(), line: idx + 1, lines: [] })
      return
    }
    const kv = line.match(/^([^:：]{1,24})[:：]\s*(.*)$/)
    if (!kv || !blocks.length) throw new Error(`Dòng ${idx + 1} không đúng định dạng: ${line}`)
    blocks.at(-1)!.lines.push({ key: kv[1].trim(), val: kv[2].trim(), line: idx + 1 })
  })
  return blocks
}

const cells = (s: string) => s.split('|').map((x) => x.trim())

function parseCsv(t: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let f = ''
  let q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          f += '"'
          i++
        } else q = false
      } else f += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(f)
      f = ''
    } else if (c === '\n') {
      row.push(f.replace(/\r$/, ''))
      rows.push(row)
      row = []
      f = ''
    } else f += c
  }
  if (f || row.length) rows.push([...row, f])
  return rows
}

const CAT_VI: Record<string, string> = {
  语素: 'Hình vị',
  词类: 'Từ loại',
  短语: 'Cụm từ',
  句子成分: 'Thành phần câu',
  句子的类型: 'Kiểu câu',
  动作的态: 'Thể của động tác',
  特殊表达法: 'Cách diễn đạt đặc biệt',
  前缀: 'Tiền tố',
  后缀: 'Hậu tố',
  名词: 'Danh từ',
  动词: 'Động từ',
  代词: 'Đại từ',
  数词: 'Số từ',
  量词: 'Lượng từ',
  副词: 'Phó từ',
  介词: 'Giới từ',
  连词: 'Liên từ',
  助词: 'Trợ từ',
  叹词: 'Thán từ',
  结构类型: 'Kiểu cấu trúc',
  主语: 'Chủ ngữ',
  谓语: 'Vị ngữ',
  宾语: 'Tân ngữ',
  定语: 'Định ngữ',
  状语: 'Trạng ngữ',
  补语: 'Bổ ngữ',
  句型: 'Mẫu câu',
  句类: 'Loại câu',
  特殊句型: 'Mẫu câu đặc biệt',
  复句: 'Câu phức',
  数的表达法: 'Cách nói số',
  时间表示法: 'Cách nói thời gian',
}

// ---------- Ngẫu nhiên cố định theo bài (build lại ra y hệt) ----------

function rng(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Ghép đáp án đúng với phương án nhiễu, trộn thứ tự */
function makeOptions(correct: string, pool: string[], r: () => number, n = 4): { options: string[]; answer: number } {
  const distract = shuffle(
    [...new Set(pool)].filter((x) => x !== correct),
    r,
  ).slice(0, n - 1)
  const options = shuffle([correct, ...distract], r)
  return { options, answer: options.indexOf(correct) }
}

const toneless = (p: string) => p.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s’']/g, '').toLowerCase()

// ---------- Biên dịch ----------

export type Level = 1 | 2 | 3
export const WORDS_PER_LESSON: Record<Level, number> = { 1: 15, 2: 20, 3: 25 }
export const GRAMMAR_COUNT: Record<Level, number> = { 1: 70, 2: 78, 3: 96 }
export const LESSON_COUNT: Record<Level, number> = { 1: 20, 2: 10, 3: 20 }
const LEVEL_NAME: Record<Level, string> = { 1: '一级', 2: '二级', 3: '三级' }

export const hasSource = (level: Level) => existsSync(`data/curated/hsk${level}/lessons.txt`)
export const buildHsk1 = () => buildLevel(1)

export function buildLevel(level: Level): BuildResult {
  const errors: Issue[] = []
  const warnings: Issue[] = []
  const byLevel = ([1, 2, 3] as Level[]).map((l) => JSON.parse(readFileSync(`public/data/words-hsk${l}.json`, 'utf8')) as Word[])
  const words = byLevel[level - 1]
  const chars = JSON.parse(readFileSync('public/data/chars.json', 'utf8')) as Char[]
  const charMap = new Map(chars.map((c) => [c.char, c]))
  // cấp thấp đứng trước: chữ trùng (还, 会…) trong câu được gắn với nghĩa ở cấp thấp
  const tool = new TextTool(byLevel.flat(), chars, level)
  const lessonId = (no: number) => lessonIdOf(no, level)

  const lessonSrc = parseBlocks(readFileSync(`data/curated/hsk${level}/lessons.txt`, 'utf8'))
  const grammarSrc = parseBlocks(readFileSync(`data/curated/hsk${level}/grammar.txt`, 'utf8'))
  const csv = parseCsv(readFileSync('data/raw/ofou/语法.csv', 'utf8')).filter((r) => r[1] === LEVEL_NAME[level])

  /** Từ của cấp đang soạn: viết chữ Hán, hoặc mã từ (hsk2-guo-2) khi một chữ có hai mục trong cấp */
  const levelWord = (h: string, where: string): Word | undefined => {
    if (h.startsWith('hsk')) {
      const w = words.find((x) => x.id === h)
      if (!w) errors.push({ where, msg: `Không có mã từ "${h}" ở HSK ${level}` })
      return w
    }
    const hits = words.filter((x) => x.hanzi === h)
    if (!hits.length) errors.push({ where, msg: `"${h}" không phải từ HSK ${level}` })
    else if (hits.length > 1) errors.push({ where, msg: `"${h}" có ${hits.length} mục ở HSK ${level} — ghi mã: ${hits.map((x) => x.id).join(' / ')}` })
    return hits.length === 1 ? hits[0] : undefined
  }

  // Thứ tự bài học của từng từ (để cảnh báo câu dùng từ chưa học)
  const lessonOfWord = new Map<string, number>()
  const lessonOfGrammar = new Map<number, string>()

  /** Tạo câu và kiểm tra phạm vi từ vựng */
  const mk = (zh: string, vi: string, where: string, lessonNo?: number): Sentence => {
    const { sentence, segs } = tool.sentence(zh, vi)
    checkScope(segs, where, lessonNo)
    if (!vi) errors.push({ where, msg: `Thiếu bản dịch: ${zh}` })
    return sentence
  }
  const checkScope = (segs: Seg[], where: string, lessonNo?: number) => {
    const bad = segs.filter((s) => s.kind === 'higher' || s.kind === 'unknown').map((s) => s.t)
    if (bad.length) errors.push({ where, msg: `Ngoài phạm vi HSK ${level}: ${bad.join(', ')}` })
    if (lessonNo != null) {
      const later = segs.filter((s) => s.word && (lessonOfWord.get(s.word.id) ?? 0) > lessonNo).map((s) => s.t)
      if (later.length) warnings.push({ where, msg: `Dùng từ của bài sau: ${[...new Set(later)].join(', ')}` })
    }
  }

  // ---- Lượt 1: danh sách từ và ngữ pháp của từng bài ----
  for (const b of lessonSrc) {
    const w = b.lines.find((l) => l.key === 'W')
    for (const h of (w?.val ?? '').split(/\s+/).filter(Boolean)) {
      const word = levelWord(h, `Bài ${b.no}`)
      if (!word) continue
      else if (lessonOfWord.has(word.id)) errors.push({ where: `Bài ${b.no}`, msg: `"${h}" đã có ở bài ${lessonOfWord.get(word.id)}` })
      else lessonOfWord.set(word.id, b.no)
    }
    const g = b.lines.find((l) => l.key === 'G')
    for (const n of (g?.val ?? '').split(/\s+/).filter(Boolean).map(Number)) {
      if (lessonOfGrammar.has(n)) errors.push({ where: `Bài ${b.no}`, msg: `Ngữ pháp ${n} đã có ở ${lessonOfGrammar.get(n)}` })
      else lessonOfGrammar.set(n, lessonId(b.no))
    }
  }
  for (const w of words) if (!lessonOfWord.has(w.id)) errors.push({ where: 'Phân bài', msg: `Từ "${w.hanzi}" chưa được xếp vào bài nào` })

  // ---- Ngữ pháp ----
  const grammar: GrammarPoint[] = []
  const grammarByNo = new Map<number, GrammarPoint>()
  for (const row of csv) {
    const no = Number(row[0])
    const src = grammarSrc.find((b) => b.no === no)
    const where = `Ngữ pháp ${no}`
    if (!src) {
      errors.push({ where, msg: 'Chưa soạn' })
      continue
    }
    const lid = lessonOfGrammar.get(no) ?? null
    const lno = lid ? Number(lid.slice(-2)) : undefined
    if (!lid) errors.push({ where, msg: 'Chưa gán vào bài nào' })
    const [title, summary = ''] = cells(src.head)
    const id = `g${level}-${String(no).padStart(2, '0')}`
    const point: GrammarPoint = {
      id,
      level,
      no,
      category: [row[2], row[3]].filter(Boolean).map((c) => CAT_VI[c] ?? c).join(' › '),
      title,
      summary,
      official: {
        item: [row[4], row[5]].filter(Boolean).join('：'),
        examples: row[6]
          .split(/\r?\n|\s\/\s/)
          .map((s) => s.trim())
          .filter(Boolean),
      },
      table: [],
      explain: [],
      mistakes: [],
      exercises: [],
      lessonId: lid,
    }
    let q = 0
    for (const l of src.lines) {
      const c = cells(l.val)
      const at = `${where} (dòng ${l.line})`
      if (l.key === 'B') {
        if (c.length < 4) errors.push({ where: at, msg: 'Bảng cần 4 cột: cấu trúc | ý nghĩa | ví dụ | dịch' })
        point.table.push({ structure: c[0], meaning: c[1], example: mk(c[2], c[3], at, lno) })
      } else if (l.key === 'G') point.explain.push(l.val)
      else if (l.key === 'S') point.compare = l.val
      else if (l.key === 'X') {
        if (c.length < 3) errors.push({ where: at, msg: 'Lỗi hay gặp cần: câu sai | câu đúng | vì sao' })
        checkScope(tool.segment(c[1]), at)
        point.mistakes.push({ wrong: c[0], right: c[1], why: c[2] })
      } else if (l.key === 'Q') {
        // đề | câu (có ___) | phương án / ... | số thứ tự đáp án | giải thích
        if (c.length < 5) {
          errors.push({ where: at, msg: 'Câu luyện cần: đề | câu | A / B / C | đáp án | giải thích' })
          continue
        }
        const options = c[2].split('/').map((s) => s.trim())
        const answer = Number(c[3]) - 1
        const filled = c[1].replace(/_{2,}/, options[answer] ?? '')
        checkScope(tool.segment(filled), at, lno)
        const zh = c[1].replace(/_{2,}/, '___')
        const pinyin = zh ? tool.sentence(zh, '').sentence.pinyin : undefined
        point.exercises.push({
          kind: 'choice',
          id: `${id}-q${++q}`,
          skill: 'reading',
          prompt: c[0],
          ...(zh ? { zh, pinyin } : {}),
          audio: '',
          options,
          answer,
          explain: c[4],
        })
      } else errors.push({ where: at, msg: `Khóa lạ "${l.key}"` })
    }
    if (!point.table.length) errors.push({ where, msg: 'Thiếu bảng cấu trúc (B:)' })
    if (!point.explain.length) errors.push({ where, msg: 'Thiếu giải thích (G:)' })
    if (point.exercises.length < 2) errors.push({ where, msg: `Cần ít nhất 2 câu luyện, mới có ${point.exercises.length}` })
    if (!point.mistakes.length) warnings.push({ where, msg: 'Chưa có mục "Người Việt hay sai" (X:)' })
    grammar.push(point)
    grammarByNo.set(no, point)
  }
  for (const n of lessonOfGrammar.keys()) if (!csv.some((r) => Number(r[0]) === n)) errors.push({ where: 'Phân bài', msg: `Không có điểm ngữ pháp số ${n}` })

  // ---- Lượt 2: câu ví dụ, hội thoại ----
  interface Parsed {
    no: number
    title: string
    desc: string
    words: Word[]
    grammar: GrammarPoint[]
    examples: Sentence[]
    dialogue: DialogueItem | null
    questions: ChoiceItem[]
  }
  const parsed: Parsed[] = []
  for (const b of lessonSrc) {
    const [title, desc = ''] = cells(b.head)
    const p: Parsed = { no: b.no, title, desc, words: [], grammar: [], examples: [], dialogue: null, questions: [] }
    const where = `Bài ${b.no}`
    for (const l of b.lines) {
      const c = cells(l.val)
      const at = `${where} (dòng ${l.line})`
      if (l.key === 'W')
        p.words = c[0]
          .split(/\s+/)
          .filter(Boolean)
          .map((h) => words.find((x) => (h.startsWith('hsk') ? x.id === h : x.hanzi === h)))
          .filter((w): w is Word => !!w)
      else if (l.key === 'G')
        p.grammar = c[0]
          .split(/\s+/)
          .filter(Boolean)
          .map((n) => grammarByNo.get(Number(n)))
          .filter((g): g is GrammarPoint => !!g)
      else if (l.key === 'E') p.examples.push(mk(c[0], c[1] ?? '', at, b.no))
      else if (l.key === 'D') p.dialogue = { kind: 'dialogue', title: c[0], scene: c[1], lines: [] }
      else if (l.key === 'Q') {
        const options = (c[1] ?? '').split('/').map((s) => s.trim())
        p.questions.push({
          kind: 'choice',
          id: `d${p.questions.length + 1}`,
          skill: 'reading',
          prompt: c[0],
          options,
          answer: Number(c[2]) - 1,
          explain: c[3] || 'Xem lại hội thoại ở trên nhé.',
        })
      } else if (!/^[A-Z]$/.test(l.key)) {
        // dòng hội thoại "Người nói: câu | dịch"
        if (!p.dialogue) errors.push({ where: at, msg: 'Dòng hội thoại nằm trước "D:"' })
        else p.dialogue.lines.push({ speaker: l.key, ...mk(c[0], c[1] ?? '', at, b.no) })
      } else errors.push({ where: at, msg: `Khóa lạ "${l.key}"` })
    }
    if (!p.dialogue || p.dialogue.lines.length < 4) errors.push({ where, msg: 'Hội thoại cần ít nhất 4 câu' })
    if (p.words.length !== WORDS_PER_LESSON[level]) warnings.push({ where, msg: `Có ${p.words.length} từ (dự kiến ${WORDS_PER_LESSON[level]})` })
    parsed.push(p)
  }
  parsed.sort((a, b) => a.no - b.no)

  // Câu ví dụ cho từng từ: ưu tiên câu "E:" của chính bài, rồi hội thoại của bài, rồi câu của bài sau
  const wordInfo = new Map<string, { lessonId: string; examples: Sentence[] }>()
  const hasWord = (s: Sentence, w: Word) => s.tokens.some((t) => t.w === w.id || t.t === w.hanzi)
  for (const p of parsed) {
    const pools = [
      p.examples,
      p.dialogue?.lines ?? [],
      ...parsed.filter((x) => x.no > p.no).flatMap((x) => [x.examples, x.dialogue?.lines ?? []]),
    ]
    for (const w of p.words) {
      const ex: Sentence[] = []
      for (const pool of pools)
        for (const s of pool)
          if (ex.length < 2 && hasWord(s, w) && !ex.some((e) => e.zh === s.zh)) ex.push({ zh: s.zh, pinyin: s.pinyin, vi: s.vi, tokens: s.tokens })
      if (ex.length < 2) errors.push({ where: `Bài ${p.no}`, msg: `Từ "${w.hanzi}" mới có ${ex.length} câu ví dụ (cần 2)` })
      wordInfo.set(w.id, { lessonId: lessonId(p.no), examples: ex })
    }
  }

  // ---- Lượt 3: dựng 7 bước ----
  const lessons: Lesson[] = []
  // Ôn nhanh ở bài đầu của HSK 2, 3: lấy từ của cấp trước
  const learned: Word[] = level > 1 ? [...byLevel[level - 2]] : []
  for (const p of parsed) {
    const id = lessonId(p.no)
    const r = rng(id)
    const allWords = words
    const meaningPool = (w: Word) =>
      shuffle(allWords, r)
        .filter((x) => x.id !== w.id && shortMeaning(x.meaningVi) !== shortMeaning(w.meaningVi) && !sharesMeaning(x, w))
        .map((x) => shortMeaning(x.meaningVi))
    const hanziPool = (w: Word, near: Word[]) =>
      shuffle([...near, ...allWords], r)
        .filter((x) => x.id !== w.id && toneless(x.pinyin) !== toneless(w.pinyin) && !sharesMeaning(x, w))
        .map((x) => x.hanzi)

    const meaningQ = (w: Word, qid: string): ChoiceItem => ({
      kind: 'choice',
      id: qid,
      skill: 'reading',
      prompt: 'Từ này nghĩa là gì?',
      zh: w.hanzi,
      pinyin: w.pinyin,
      ...makeOptions(shortMeaning(w.meaningVi), meaningPool(w), r),
      explain: `${w.hanzi} (${w.pinyin}): ${w.meaningVi}.`,
    })
    const listenQ = (w: Word, qid: string): ChoiceItem => ({
      kind: 'choice',
      id: qid,
      skill: 'listening',
      prompt: 'Nghe và chọn chữ đúng',
      audio: w.hanzi,
      ...makeOptions(w.hanzi, hanziPool(w, p.words), r),
      explain: `Bạn vừa nghe "${w.pinyin}" — ${w.hanzi}, nghĩa là ${shortMeaning(w.meaningVi)}.`,
    })
    const hanziQ = (w: Word, qid: string): ChoiceItem => ({
      kind: 'choice',
      id: qid,
      skill: 'reading',
      prompt: `Từ nào nghĩa là “${shortMeaning(w.meaningVi)}”?`,
      audio: '',
      ...makeOptions(w.hanzi, hanziPool(w, p.words), r),
      explain: `${w.hanzi} (${w.pinyin}) nghĩa là ${w.meaningVi}.`,
    })
    const pinyinQ = (w: Word, qid: string): InputItem => ({
      kind: 'input',
      id: qid,
      skill: 'writing',
      mode: 'pinyin',
      prompt: `Gõ pinyin của từ “${shortMeaning(w.meaningVi)}”`,
      zh: w.hanzi,
      audio: '',
      hint: 'Gõ dấu hoặc số thanh đều được, ví dụ: ni3 hao3',
      answers: [w.pinyin],
      explain: `${w.hanzi} đọc là ${w.pinyin}.`,
    })

    // Bước 1: Ôn nhanh (Mốc 5 sẽ thay bằng thẻ SRS đến hạn)
    const review: LessonItem[] = []
    if (!learned.length) {
      for (const [k, key] of ['ni3 hao3', 'lao3 shi1', 'zai4 jian4', 'xue2 sheng1'].entries()) {
        const syl = key.split(' ')
        const variants = [syl, ...[1, 2, 3, 4].map((t) => syl.map((s, i) => (i === k % syl.length ? s.slice(0, -1) + t : s)))]
        const opts = [...new Set(variants.map((v) => v.map(toMarked).join(' ')))]
        const correct = syl.map(toMarked).join(' ')
        review.push({
          kind: 'choice',
          id: `r${k + 1}`,
          skill: 'listening',
          prompt: 'Ôn Nhập môn: nghe và chọn pinyin đúng',
          audio: key,
          ...makeOptions(correct, opts, r),
          explain: `Bạn vừa nghe "${correct}".`,
        })
      }
    } else {
      const prev = learned.slice(-15)
      const older = learned.length > 15 ? learned.slice(0, -15) : prev
      shuffle(prev, r)
        .slice(0, 3)
        .forEach((w, k) => review.push(meaningQ(w, `r${k + 1}`)))
      shuffle(older, r)
        .slice(0, 2)
        .forEach((w, k) => review.push(listenQ(w, `r${k + 4}`)))
    }

    // Bước 2: Từ mới
    const wordItems: LessonItem[] = p.words.map((w) => ({ kind: 'word', word: wordCard(w) }))

    // Bước 3: Ngữ pháp — thẻ giải thích rồi các câu luyện của điểm đó
    const grammarItems: LessonItem[] = p.grammar.flatMap((g) => [{ kind: 'grammar' as const, point: g }, ...g.exercises])

    // Bước 4: Hội thoại + câu hỏi hiểu
    const dialogueItems: LessonItem[] = p.dialogue ? [p.dialogue, ...p.questions] : []

    // Bước 5: Luyện tập (trộn 4 kỹ năng)
    const ws = shuffle(p.words, r)
    const sentences = [...p.examples, ...(p.dialogue?.lines ?? [])].filter((s) => s.tokens.length > 2)
    const sentencePick = shuffle(sentences, r)
    const practice: LessonItem[] = []
    ws.slice(0, 3).forEach((w, k) => practice.push(meaningQ(w, `p${k + 1}`)))
    ws.slice(3, 6).forEach((w, k) => practice.push(listenQ(w, `p${k + 4}`)))
    sentencePick.slice(0, 2).forEach((s, k) =>
      practice.push({
        kind: 'choice',
        id: `p${k + 7}`,
        skill: 'listening',
        prompt: 'Nghe câu và chọn nghĩa đúng',
        audio: s.zh,
        ...makeOptions(
          s.vi,
          sentences.filter((x) => x.zh !== s.zh).map((x) => x.vi),
          r,
        ),
        explain: `${s.zh} — ${s.pinyin} — ${s.vi}`,
      }),
    )
    ws.slice(6, 8).forEach((w, k) => practice.push(pinyinQ(w, `p${k + 9}`)))
    sentencePick.slice(2, 4).forEach((s, k) =>
      practice.push({ kind: 'speak', id: `p${k + 11}`, zh: s.zh, pinyin: s.pinyin, audio: s.zh, vi: s.vi } satisfies SpeakItem),
    )
    // Chữ tập viết: HSK 1 tùy chọn; từ HSK 2 ưu tiên chữ nằm trong danh sách phải viết tay của cấp
    const mustWrite = level > 1 ? ws.flatMap((w) => [...w.hanzi].map((c, i) => ({ w, c, i }))).find((x) => charMap.get(x.c)?.writeLevel === level) : undefined
    const strokeWord = mustWrite?.w ?? ws.find((w) => [...w.hanzi].length === 1) ?? ws[0]
    const strokeIdx = mustWrite?.i ?? 0
    const strokeSyl = syllablesMarked(strokeWord.pinyin)
    practice.push({
      kind: 'stroke',
      char: [...strokeWord.hanzi][strokeIdx],
      pinyin: strokeSyl.length === [...strokeWord.hanzi].length ? strokeSyl[strokeIdx] : strokeSyl[0],
      vi: mustWrite && [...strokeWord.hanzi].length > 1 ? `chữ trong ${strokeWord.hanzi} (${shortMeaning(strokeWord.meaningVi)})` : shortMeaning(strokeWord.meaningVi),
      note: mustWrite
        ? `Chữ này nằm trong danh sách phải viết tay ở HSK ${level}. Tập thêm ở Luyện viết nhé.`
        : 'Ở HSK 1, viết tay là tùy chọn — bạn có thể bỏ qua nếu chưa muốn tập.',
      practice: true,
    } satisfies StrokeItem)

    // Bước 6: Kiểm tra (≥ 80% là Thành thạo)
    const test: LessonItem[] = []
    const tw = shuffle(p.words, rng(id + ':test'))
    tw.slice(0, 3).forEach((w, k) => test.push(meaningQ(w, `t${k + 1}`)))
    tw.slice(3, 5).forEach((w, k) => test.push(listenQ(w, `t${k + 4}`)))
    tw.slice(5, 7).forEach((w, k) => test.push(hanziQ(w, `t${k + 6}`)))
    test.push(pinyinQ(tw[7], 't8'))
    const gq = p.grammar.map((g) => g.exercises.at(-1)).filter((x): x is ChoiceItem => !!x)
    for (const [k, ex] of gq.slice(0, 2).entries()) test.push({ ...ex, id: `t${9 + k}` })
    let extra = 8
    while (test.length < 10) test.push(meaningQ(tw[extra++ % tw.length], `t${test.length + 1}`))

    const steps: LessonStep[] = [
      { kind: 'review', title: 'Ôn nhanh', items: review },
      { kind: 'words', title: 'Từ mới', items: wordItems },
      { kind: 'grammar', title: 'Ngữ pháp', items: grammarItems },
      { kind: 'dialogue', title: 'Hội thoại', items: dialogueItems },
      { kind: 'practice', title: 'Luyện tập', items: practice },
      { kind: 'test', title: 'Kiểm tra', items: test },
      { kind: 'summary', title: 'Tổng kết', items: [] },
    ]
    for (const st of steps)
      for (const it of st.items)
        if (it.kind === 'choice' && (it.answer < 0 || it.answer >= it.options.length || it.options.length < 2))
          errors.push({ where: `${id} ${st.title}`, msg: `Câu ${it.id}: đáp án không hợp lệ` })

    lessons.push({
      id,
      stage: level,
      order: p.no,
      title: `Bài ${p.no}: ${p.title}`,
      desc: p.desc,
      minutes: 30,
      passScore: 0.8,
      aiWritten: true,
      words: p.words.map((w) => w.id),
      grammar: p.grammar.map((g) => g.id),
      steps,
    })
    learned.push(...p.words)
  }

  function wordCard(w: Word): WordCard {
    const syl = syllablesMarked(w.pinyin)
    const cs = [...w.hanzi]
    return {
      id: w.id,
      hanzi: w.hanzi,
      pinyin: w.pinyin,
      pos: w.pos,
      meaningVi: w.meaningVi,
      hanViet: w.hanViet,
      ...(w.hanVietNote ? { hanVietNote: w.hanVietNote } : {}),
      ...(w.hanVietExplain ? { hanVietExplain: w.hanVietExplain } : {}),
      examples: wordInfo.get(w.id)?.examples ?? [],
      chars: cs.map((c, i) => tool.charInfo(c, syl.length === cs.length ? syl[i] : '')),
    }
  }

  const meta: LessonMeta[] = lessons.map(({ id, stage, order, title, desc, minutes, words, grammar }) => ({ id, stage, order, title, desc, minutes, words, grammar }))
  const seen = new Set<string>()
  const sentences: BankSentence[] = []
  for (const p of parsed)
    for (const sn of [...(p.dialogue?.lines ?? []), ...p.examples]) {
      if (seen.has(sn.zh)) continue
      seen.add(sn.zh)
      sentences.push({ zh: sn.zh, pinyin: sn.pinyin, vi: sn.vi, tokens: sn.tokens, lessonId: lessonId(p.no), level })
    }
  return { lessons, meta, grammar, wordInfo, sentences, errors, warnings }
}

export const lessonIdOf = (no: number, level = 1) => `hsk${level}-bai-${String(no).padStart(2, '0')}`

/** Hai từ đồng nghĩa (ví dụ 哪儿 / 哪里) không nên làm phương án nhiễu của nhau */
function sharesMeaning(a: Word, b: Word): boolean {
  const first = (w: Word) => w.meaningVi.split(/[;,(]/)[0].trim().toLowerCase()
  return first(a) === first(b)
}
