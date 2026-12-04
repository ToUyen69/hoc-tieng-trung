// Tạo đề thi thử HSK từ ngân hàng câu, truyện và từ vựng có sẵn (DẠNG ĐỀ MÔ PHỎNG, không phải đề chính thức).
// Số câu và thời gian theo bảng ở PROMPT Phần 1 và Phần 6; dạng câu hỏi là mô phỏng hợp lý.
// Hàm thuần: cùng (cấp, số đề) luôn ra cùng một đề, để làm lại hoặc xem lại được.
import type { BankSentence } from '../../data/load'
import type { HskLevel, Word } from '../../data/types'
import type { Story } from '../../content/types'
import type { Skill } from '../../db/types'

export type ExamSkill = Skill

export interface ChoiceQ {
  id: string
  kind: 'choice'
  skill: 'listening' | 'reading'
  /** Nhóm dạng câu (để hiện hướng dẫn) */
  part: 'listen-tf' | 'listen-pick' | 'listen-passage' | 'read-fill' | 'read-passage'
  /** Câu / đoạn được đọc to (phần Nghe) */
  audio?: string
  /** Đoạn văn hiển thị (phần Đọc) */
  passage?: string
  /** Câu hỏi hoặc câu có chỗ trống, tiếng Trung */
  prompt: string
  promptPinyin?: string
  options: string[]
  optionPinyin?: string[]
  answer: number
  /** Giải thích tiếng Việt hiện sau khi nộp bài */
  explain: string
}

export interface OrderQ {
  id: string
  kind: 'order'
  skill: 'writing'
  part: 'write-order'
  pieces: string[]
  answer: string
  explain: string
}

export interface HanziQ {
  id: string
  kind: 'hanzi'
  skill: 'writing'
  part: 'write-hanzi'
  /** Câu có chỗ trống, chỗ trống ghi pinyin: 我们去（xué）校 */
  prompt: string
  pinyin: string
  answer: string
  explain: string
}

export interface SpeakQ {
  id: string
  kind: 'speak'
  skill: 'speaking'
  part: 'speak-repeat' | 'speak-answer'
  audio: string
  /** Câu mẫu dùng để chấm (câu nhắc lại, hoặc nội dung trả lời đúng) */
  target: string
  prompt: string
  explain: string
}

export type ExamQ = ChoiceQ | OrderQ | HanziQ | SpeakQ

export interface ExamSection {
  skill: ExamSkill
  questions: ExamQ[]
}

export interface Exam {
  id: string
  level: HskLevel
  no: number
  minutes: number
  /** Bài thi Nói (HSK 3) làm riêng sau phần chính, có đồng hồ riêng */
  speakingMinutes: number
  sections: ExamSection[]
}

interface Plan {
  minutes: number
  listening: { tf: number; pick: number; passage: number }
  reading: { fill: number; passage: number }
  writing?: { order: number; hanzi: number }
  speaking?: { minutes: number; repeat: number; answer: number }
}

/** Số câu từng phần theo đề cương HSK 3.0 (Nghe/Đọc/Viết: 20+20, 25+25+10, 30+30+10; HSK 3 thêm Nói ~15 phút) */
export const EXAM_PLAN: Record<HskLevel, Plan> = {
  1: { minutes: 40, listening: { tf: 6, pick: 9, passage: 5 }, reading: { fill: 12, passage: 8 } },
  2: { minutes: 60, listening: { tf: 7, pick: 10, passage: 8 }, reading: { fill: 15, passage: 10 }, writing: { order: 5, hanzi: 5 } },
  3: {
    minutes: 83,
    listening: { tf: 8, pick: 12, passage: 10 },
    reading: { fill: 15, passage: 15 },
    writing: { order: 5, hanzi: 5 },
    speaking: { minutes: 15, repeat: 6, answer: 4 },
  },
}

/** Số đề mỗi cấp */
export const EXAMS_PER_LEVEL = 5

export const sectionCounts = (level: HskLevel): Partial<Record<ExamSkill, number>> => {
  const p = EXAM_PLAN[level]
  return {
    listening: p.listening.tf + p.listening.pick + p.listening.passage,
    reading: p.reading.fill + p.reading.passage,
    ...(p.writing ? { writing: p.writing.order + p.writing.hanzi } : {}),
    ...(p.speaking ? { speaking: p.speaking.repeat + p.speaking.answer } : {}),
  }
}

export const examId = (level: HskLevel, no: number) => `hsk${level}-de-${no}`

export interface ExamData {
  sentences: BankSentence[]
  stories: Story[]
  words: Word[]
  /** Chữ phải viết tay đến cấp này (HSK 2: 100 chữ, HSK 3: 250 chữ) */
  writeChars: Set<string>
}

/** Bộ sinh số ngẫu nhiên có hạt giống */
export function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function shuffled<T>(arr: readonly T[], rnd: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const PUNCT = /^[，。！？、：；“”"（）《》…\s,.!?]+$/
const wordTokens = (s: BankSentence) => s.tokens.filter((t) => !PUNCT.test(t.t))
const levelOfId = (id: string) => Number(/^hsk(\d)/.exec(id)?.[1] ?? 0)

/** Chèn đáp án đúng vào vị trí ngẫu nhiên giữa các phương án sai */
function withAnswer(right: string, wrong: string[], rnd: () => number): { options: string[]; answer: number } {
  const answer = Math.floor(rnd() * (wrong.length + 1))
  const options = wrong.slice()
  options.splice(answer, 0, right)
  return { options, answer }
}

/** Lấy lần lượt từ một danh sách đã trộn, hết thì trộn lại (đề vẫn đủ câu khi ngân hàng nhỏ) */
function cycler<T>(items: readonly T[], rnd: () => number): () => T {
  let pool: T[] = []
  return () => {
    if (!pool.length) pool = shuffled(items, rnd)
    return pool.pop()!
  }
}

export function buildExam(level: HskLevel, no: number, data: ExamData): Exam {
  const plan = EXAM_PLAN[level]
  const rnd = seeded(level * 1000 + no * 7919)
  const id = examId(level, no)
  const showPinyin = level <= 2
  const levelWords = data.words.filter((w) => w.level === level)
  const wordById = new Map(data.words.map((w) => [w.id, w]))
  const sentences = data.sentences.filter((s) => s.zh.length >= 4 && s.zh.length <= 24 && wordTokens(s).length >= 3)
  const nextSentence = cycler(sentences, rnd)
  let n = 0
  const qid = (p: string) => `${p}-${++n}`

  // ---- Nghe ----
  const listening: ExamQ[] = []
  for (let i = 0; i < plan.listening.tf; i++) {
    const s = nextSentence()
    const inside = wordTokens(s).filter((t) => t.w && t.t.length <= 3)
    const yes = rnd() < 0.5 && inside.length > 0
    const own = new Set(wordTokens(s).map((t) => t.t))
    let w: Word | undefined
    if (yes) w = wordById.get(inside[Math.floor(rnd() * inside.length)].w!)
    if (!w) {
      const others = levelWords.filter((x) => !own.has(x.hanzi) && ![...x.hanzi].some((c) => s.zh.includes(c)))
      w = others[Math.floor(rnd() * others.length)]
    }
    const has = own.has(w.hanzi)
    listening.push({
      id: qid('tf'),
      kind: 'choice',
      skill: 'listening',
      part: 'listen-tf',
      audio: s.zh,
      prompt: w.hanzi,
      promptPinyin: showPinyin ? w.pinyin : undefined,
      options: ['√', '×'],
      answer: has ? 0 : 1,
      explain: `Câu đọc: ${s.zh} (${s.vi}). Câu ${has ? 'có' : 'không có'} từ ${w.hanzi} (${w.pinyin}: ${w.meaningVi}).`,
    })
  }
  for (let i = 0; i < plan.listening.pick; i++) {
    const s = nextSentence()
    // phương án sai: câu khác có độ dài gần bằng, ưu tiên câu dùng chung từ
    const own = new Set(wordTokens(s).map((t) => t.t))
    const near = shuffled(
      sentences.filter((x) => x.zh !== s.zh && Math.abs(x.zh.length - s.zh.length) <= 4),
      rnd,
    ).sort((a, b) => wordTokens(b).filter((t) => own.has(t.t)).length - wordTokens(a).filter((t) => own.has(t.t)).length)
    const wrong = near.slice(0, 2)
    const { options, answer } = withAnswer(s.zh, wrong.map((x) => x.zh), rnd)
    const pin = new Map([s, ...wrong].map((x) => [x.zh, x.pinyin]))
    listening.push({
      id: qid('pick'),
      kind: 'choice',
      skill: 'listening',
      part: 'listen-pick',
      audio: s.zh,
      prompt: '',
      options,
      optionPinyin: showPinyin ? options.map((o) => pin.get(o) ?? '') : undefined,
      answer,
      explain: `Câu đọc: ${s.zh} — ${s.vi}`,
    })
  }

  // câu hỏi truyện: chia cho phần Nghe đoạn văn và Đọc hiểu, không trùng trong một đề
  const storyQs = shuffled(
    data.stories.flatMap((st) => st.questions.map((q, qi) => ({ st, q, qi }))),
    rnd,
  )
  const nextStoryQ = cycler(storyQs, rnd)
  const storyText = (st: Story) => st.paragraphs.map((p) => p.map((x) => x.zh).join('')).join('\n')
  const storyVi = (st: Story) => st.paragraphs.map((p) => p.map((x) => x.vi).join(' ')).join(' ')
  const storyQ = (part: 'listen-passage' | 'read-passage', skill: 'listening' | 'reading'): ChoiceQ => {
    const { st, q } = nextStoryQ()
    return {
      id: qid(part === 'listen-passage' ? 'lp' : 'rp'),
      kind: 'choice',
      skill,
      part,
      ...(skill === 'listening' ? { audio: storyText(st).replace(/\n/g, '') } : { passage: storyText(st) }),
      prompt: q.zh,
      promptPinyin: showPinyin ? q.pinyin : undefined,
      options: q.options,
      answer: q.answer,
      explain: `${q.vi} → ${q.options[q.answer]}. Bài: “${st.titleVi}” — ${storyVi(st)}`,
    }
  }
  for (let i = 0; i < plan.listening.passage; i++) listening.push(storyQ('listen-passage', 'listening'))

  // ---- Đọc ----
  const reading: ExamQ[] = []
  const fillable = sentences.filter((s) => wordTokens(s).some((t) => t.w && levelOfId(t.w) === level))
  const nextFill = cycler(fillable.length ? fillable : sentences, rnd)
  for (let i = 0; i < plan.reading.fill; i++) {
    const s = nextFill()
    const cands = wordTokens(s).filter((t) => t.w && wordById.has(t.w) && levelOfId(t.w) === level)
    const tok = cands.length ? cands[Math.floor(rnd() * cands.length)] : wordTokens(s).find((t) => t.w && wordById.has(t.w))!
    const w = wordById.get(tok.w!)!
    const samePos = levelWords.filter((x) => x.hanzi !== w.hanzi && x.pos.some((p) => w.pos.includes(p)) && !s.zh.includes(x.hanzi))
    const pool = samePos.length >= 3 ? samePos : levelWords.filter((x) => x.hanzi !== w.hanzi && !s.zh.includes(x.hanzi))
    const wrong = shuffled(pool, rnd).filter((x, k, arr) => arr.findIndex((y) => y.hanzi === x.hanzi) === k).slice(0, 3)
    const { options, answer } = withAnswer(w.hanzi, wrong.map((x) => x.hanzi), rnd)
    const pin = new Map([w, ...wrong].map((x) => [x.hanzi, x.pinyin]))
    const idx = s.tokens.indexOf(tok)
    reading.push({
      id: qid('fill'),
      kind: 'choice',
      skill: 'reading',
      part: 'read-fill',
      prompt: s.tokens.map((t, k) => (k === idx ? '（　　）' : t.t)).join(''),
      options,
      optionPinyin: showPinyin ? options.map((o) => pin.get(o) ?? '') : undefined,
      answer,
      explain: `${s.zh} — ${s.vi}. ${w.hanzi} (${w.pinyin}): ${w.meaningVi}.`,
    })
  }
  for (let i = 0; i < plan.reading.passage; i++) reading.push(storyQ('read-passage', 'reading'))

  const sections: ExamSection[] = [
    { skill: 'listening', questions: listening },
    { skill: 'reading', questions: reading },
  ]

  // ---- Viết ----
  if (plan.writing) {
    const writing: ExamQ[] = []
    const orderable = sentences.filter((s) => {
      const k = wordTokens(s).length
      return k >= 4 && k <= 8 && /[。？！]$/.test(s.zh)
    })
    const nextOrder = cycler(orderable, rnd)
    for (let i = 0; i < plan.writing.order; i++) {
      const s = nextOrder()
      // bỏ dấu câu cuối, giữ dấu câu giữa câu dính vào từ đứng trước
      const parts: string[] = []
      for (const t of s.tokens.slice(0, -1)) {
        if (PUNCT.test(t.t) && parts.length) parts[parts.length - 1] += t.t
        else parts.push(t.t)
      }
      let pieces = shuffled(parts, rnd)
      for (let k = 0; k < 5 && pieces.join('') === parts.join(''); k++) pieces = shuffled(parts, rnd)
      writing.push({
        id: qid('order'),
        kind: 'order',
        skill: 'writing',
        part: 'write-order',
        pieces,
        answer: parts.join(''),
        explain: `${s.zh} — ${s.vi}`,
      })
    }
    const hanziable = sentences.filter((s) => [...s.zh].some((c) => data.writeChars.has(c)))
    const nextHanzi = cycler(hanziable, rnd)
    for (let i = 0; i < plan.writing.hanzi; i++) {
      const s = nextHanzi()
      const spots: { tok: number; ch: number }[] = []
      s.tokens.forEach((t, ti) => [...t.t].forEach((c, ci) => data.writeChars.has(c) && t.p && spots.push({ tok: ti, ch: ci })))
      const spot = spots[Math.floor(rnd() * spots.length)]
      const tok = s.tokens[spot.tok]
      const chars = [...tok.t]
      const sylls = splitSyllables(tok.p!, chars.length)
      const pin = sylls[spot.ch] || tok.p!
      const prompt = s.tokens
        .map((t, ti) => (ti === spot.tok ? chars.map((c, ci) => (ci === spot.ch ? `（${pin}）` : c)).join('') : t.t))
        .join('')
      writing.push({
        id: qid('hanzi'),
        kind: 'hanzi',
        skill: 'writing',
        part: 'write-hanzi',
        prompt,
        pinyin: pin,
        answer: chars[spot.ch],
        explain: `${s.zh} — ${s.vi}. Chữ cần viết: ${chars[spot.ch]} (${pin}).`,
      })
    }
    sections.push({ skill: 'writing', questions: writing })
  }

  // ---- Nói (HSK 3) ----
  if (plan.speaking) {
    const speaking: ExamQ[] = []
    const short = sentences.filter((s) => s.zh.length >= 6 && s.zh.length <= 16)
    const nextShort = cycler(short, rnd)
    for (let i = 0; i < plan.speaking.repeat; i++) {
      const s = nextShort()
      speaking.push({
        id: qid('repeat'),
        kind: 'speak',
        skill: 'speaking',
        part: 'speak-repeat',
        audio: s.zh,
        target: s.zh,
        prompt: s.zh,
        explain: `${s.zh} — ${s.vi}`,
      })
    }
    for (let i = 0; i < plan.speaking.answer; i++) {
      const { st, q } = nextStoryQ()
      const right = q.options[q.answer]
      speaking.push({
        id: qid('answer'),
        kind: 'speak',
        skill: 'speaking',
        part: 'speak-answer',
        audio: storyText(st).replace(/\n/g, '') + q.zh,
        target: right,
        prompt: q.zh,
        explain: `${q.vi} → ${right}. Bài: “${st.titleVi}”.`,
      })
    }
    sections.push({ skill: 'speaking', questions: speaking })
  }

  return { id, level, no, minutes: plan.minutes, speakingMinutes: plan.speaking?.minutes ?? 0, sections }
}

/** Tách pinyin của một từ thành từng âm tiết (đủ dùng cho pinyin có dấu, không có dấu cách) */
export function splitSyllables(pinyin: string, count: number): string[] {
  const parts = pinyin.split(/[\s'’-]+/).filter(Boolean)
  if (parts.length === count) return parts
  const out: string[] = []
  const re = /([bpmfdtnlgkhjqxzcsryw]h?)?[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(ng|n|r)?(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])/gi
  for (const p of parts) out.push(...(p.match(re) ?? [p]))
  return out.length === count ? out : Array.from({ length: count }, (_, i) => (i === 0 ? pinyin : ''))
}

// ---- Chấm điểm ----
export type ExamAnswer = number | string | boolean | null

export function isCorrect(q: ExamQ, a: ExamAnswer | undefined): boolean {
  if (a == null) return false
  switch (q.kind) {
    case 'choice':
      return a === q.answer
    case 'order':
      return a === q.answer
    case 'hanzi':
      return typeof a === 'string' && a.trim() === q.answer
    case 'speak':
      return a === true
  }
}

export interface ExamScore {
  sections: Partial<Record<ExamSkill, { correct: number; total: number }>>
  correct: number
  total: number
  wrong: ExamQ[]
}

export function scoreExam(exam: Exam, answers: Record<string, ExamAnswer>, skills?: ExamSkill[]): ExamScore {
  const out: ExamScore = { sections: {}, correct: 0, total: 0, wrong: [] }
  for (const s of exam.sections) {
    if (skills && !skills.includes(s.skill)) continue
    let c = 0
    for (const q of s.questions) {
      if (isCorrect(q, answers[q.id])) c++
      else out.wrong.push(q)
    }
    out.sections[s.skill] = { correct: c, total: s.questions.length }
    out.correct += c
    out.total += s.questions.length
  }
  return out
}

/** Mốc "đạt" tham khảo của bản mô phỏng (đề cương không công bố cách quy đổi điểm) */
export const PASS_RATIO = 0.6
