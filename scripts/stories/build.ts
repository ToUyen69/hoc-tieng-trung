// Dựng truyện đọc phân cấp từ data/curated/stories/hsk{n}.txt và kiểm tra từ vựng:
// mọi từ trong truyện (và câu hỏi) phải thuộc HSK ≤ n, hoặc là tên riêng cho phép.
import { existsSync, readFileSync } from 'node:fs'
import type { Char, Word } from '../../src/data/types.ts'
import type { Sentence } from '../../src/content/types.ts'
import { TextTool, type Seg } from '../lessons/text.ts'
import type { Issue } from '../lessons/build.ts'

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
  /** số chữ Hán trong truyện */
  charCount: number
  /** đọc được sau bài số mấy (theo từ khó nhất), null nếu không rõ */
  afterLesson: number | null
  aiWritten: true
}

export const STORY_MIN_PER_LEVEL = 15

/** Trộn có hạt giống để file tạo ra ổn định giữa các lần chạy */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

export function buildStories(level: number): { stories: Story[]; errors: Issue[]; warnings: Issue[] } {
  const file = `data/curated/stories/hsk${level}.txt`
  const errors: Issue[] = []
  const warnings: Issue[] = []
  if (!existsSync(file)) return { stories: [], errors, warnings }
  const words = [1, 2, 3].flatMap((l) => JSON.parse(readFileSync(`public/data/words-hsk${l}.json`, 'utf8')) as Word[])
  const chars = JSON.parse(readFileSync('public/data/chars.json', 'utf8')) as Char[]
  const tool = new TextTool(words, chars, level)
  const lessonOf = new Map(words.filter((w) => w.lessonId).map((w) => [w.id, Number(w.lessonId!.match(/(\d+)$/)?.[1])]))

  const stories: Story[] = []
  let cur: Story | null = null
  let para: Sentence[] = []
  let maxLesson = 0

  const check = (segs: Seg[], where: string) => {
    for (const s of segs) {
      if (s.kind === 'higher') errors.push({ where, msg: `"${s.t}" là từ HSK ${s.word?.level}, vượt cấp ${level}` })
      else if (s.kind === 'unknown') errors.push({ where, msg: `"${s.t}" không thuộc từ vựng HSK 1–${level}` })
      else if (s.word && s.word.level === level) maxLesson = Math.max(maxLesson, lessonOf.get(s.word.id) ?? 0)
    }
  }
  const finish = () => {
    if (!cur) return
    if (para.length) cur.paragraphs.push(para)
    para = []
    cur.charCount = cur.paragraphs.flat().reduce((n, s) => n + [...s.zh].filter((c) => /\p{Script=Han}/u.test(c)).length, 0)
    cur.afterLesson = maxLesson || null
    if (cur.questions.length < 2) errors.push({ where: cur.id, msg: `Chỉ có ${cur.questions.length} câu hỏi (cần ≥ 2)` })
    if (cur.paragraphs.flat().length < 5) errors.push({ where: cur.id, msg: 'Truyện quá ngắn (cần ≥ 5 câu)' })
    stories.push(cur)
  }

  readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((raw, idx) => {
      const line = raw.trim()
      const where = `${file}:${idx + 1}`
      if (line.startsWith('#')) return
      if (!line) {
        if (para.length && cur) cur.paragraphs.push(para)
        para = []
        return
      }
      const head = line.match(/^@(\d+)\s+(\S+)\s+(.+?)\s*\|\s*(.+)$/)
      if (head) {
        finish()
        maxLesson = 0
        const [, no, emoji, title, titleVi] = head
        const t = tool.sentence(title, titleVi)
        check(t.segs, where)
        cur = {
          id: `hsk${level}-truyen-${no}`,
          level,
          no: Number(no),
          emoji,
          title,
          titleVi,
          titleSentence: t.sentence,
          paragraphs: [],
          questions: [],
          charCount: 0,
          afterLesson: null,
          aiWritten: true,
        }
        return
      }
      if (!cur) return errors.push({ where, msg: 'Dòng nằm ngoài truyện nào' })
      const story: Story = cur
      const cells = line.replace(/^Q\s+/, '').split('|').map((c) => c.trim())
      if (line.startsWith('Q ')) {
        const [zh, vi, ...opts] = cells
        if (opts.length < 2) return errors.push({ where, msg: 'Câu hỏi cần ít nhất 2 phương án' })
        const q = tool.sentence(zh, vi)
        check(q.segs, where)
        for (const o of opts) check(tool.segment(o), `${where} (phương án "${o}")`)
        const rnd = seeded(story.no * 131 + story.questions.length * 17 + level)
        const order = opts.map((o, i) => ({ o, i, r: rnd() })).sort((a, b) => a.r - b.r)
        story.questions.push({ zh, pinyin: q.sentence.pinyin, vi, options: order.map((x) => x.o), answer: order.findIndex((x) => x.i === 0) })
        return
      }
      if (cells.length !== 2 || !cells[1]) return errors.push({ where, msg: 'Câu cần dạng: 中文 | bản dịch' })
      const s = tool.sentence(cells[0], cells[1])
      check(s.segs, where)
      para.push(s.sentence)
    })
  finish()

  const ids = stories.map((s) => s.id)
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) errors.push({ where: file, msg: `Trùng mã truyện ${id}` })
  if (stories.length < STORY_MIN_PER_LEVEL) errors.push({ where: file, msg: `Có ${stories.length} truyện HSK ${level} (cần ≥ ${STORY_MIN_PER_LEVEL})` })
  return { stories, errors, warnings }
}
