// Kiểm tra nội dung bài học HSK 1–3: chạy: npm run validate-content (thêm -- --all để xem cả lưu ý)
//  - mỗi từ của cấp nằm đúng một bài (15/20/25 từ một bài), mỗi từ có 2 câu ví dụ
//  - đủ 70/78/96 điểm ngữ pháp, mỗi điểm gán vào đúng một bài, có bảng, giải thích, ≥ 2 câu luyện
//  - câu ví dụ / hội thoại / câu luyện chỉ dùng từ đến cấp đó (và vài tên riêng cho phép)
//  - đáp án hợp lệ; file bài học đã tạo khớp với nguồn (đã chạy build-lessons)
// Lưu ý (không phải lỗi): câu dùng từ của bài sau, bài không đúng 15 từ...
import { existsSync, readFileSync } from 'node:fs'
import { buildLevel, GRAMMAR_COUNT, hasSource, LESSON_COUNT, type Issue, type Level } from './lessons/build.ts'
import { printIssues } from './lessons/report.ts'
import { buildStories, STORY_MIN_PER_LEVEL } from './stories/build.ts'

const res: { errors: Issue[]; warnings: Issue[] } = { errors: [], warnings: [] }
let lessonCount = 0
let grammarCount = 0
for (const level of [1, 2, 3] as Level[]) {
  if (!hasSource(level)) {
    res.warnings.push({ where: `HSK ${level}`, msg: 'Chưa có nguồn bài học' })
    continue
  }
  const r = buildLevel(level)
  res.errors.push(...r.errors)
  res.warnings.push(...r.warnings)
  lessonCount += r.lessons.length
  grammarCount += r.grammar.length
  if (r.grammar.length !== GRAMMAR_COUNT[level]) res.errors.push({ where: 'Ngữ pháp', msg: `Có ${r.grammar.length}/${GRAMMAR_COUNT[level]} điểm ngữ pháp HSK ${level}` })
  if (r.lessons.length !== LESSON_COUNT[level]) res.warnings.push({ where: 'Bài học', msg: `Có ${r.lessons.length} bài HSK ${level} (dự kiến ${LESSON_COUNT[level]})` })

  for (const l of r.lessons) {
    const file = `src/content/hsk${level}/lessons/${l.id}.json`
    if (!existsSync(file) || readFileSync(file, 'utf8') !== JSON.stringify(l) + '\n')
      res.errors.push({ where: l.id, msg: 'File bài học cũ hơn nguồn — chạy: node scripts/build-lessons.ts' })
    const ids = l.steps.flatMap((s) => s.items).flatMap((it) => ('id' in it ? [it.id] : []))
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i)
    if (dup.length) res.errors.push({ where: l.id, msg: `Mã câu hỏi trùng: ${dup.join(', ')}` })
    for (const s of l.steps)
      for (const it of s.items)
        if (it.kind === 'choice' && new Set(it.options).size !== it.options.length)
          res.errors.push({ where: `${l.id} ${s.title}`, msg: `Câu ${it.id} có phương án trùng` })
    const practice = l.steps.find((s) => s.kind === 'practice')?.items.length ?? 0
    if (practice < 10 || practice > 15) res.errors.push({ where: l.id, msg: `Luyện tập có ${practice} câu (cần 10–15)` })
    const grammarQ = l.steps.find((s) => s.kind === 'grammar')?.items.filter((i) => i.kind === 'choice').length ?? 0
    if (grammarQ < 3) res.errors.push({ where: l.id, msg: `Bước ngữ pháp có ${grammarQ} câu luyện (cần ≥ 3)` })
  }
}

// ---- Truyện đọc: mỗi cấp có file nguồn cần ≥ 15 truyện, chỉ dùng từ trong cấp ----
let storyCount = 0
for (const level of [1, 2, 3]) {
  const st = buildStories(level)
  if (!st.stories.length && !st.errors.length) {
    res.errors.push({ where: `Truyện HSK ${level}`, msg: `Chưa có truyện (cần ≥ ${STORY_MIN_PER_LEVEL})` })
    continue
  }
  res.errors.push(...st.errors)
  res.warnings.push(...st.warnings)
  storyCount += st.stories.length
  const out = `public/data/stories-hsk${level}.json`
  if (!existsSync(out) || readFileSync(out, 'utf8') !== JSON.stringify(st.stories) + '\n')
    res.errors.push({ where: out, msg: 'File truyện cũ hơn nguồn — chạy: node scripts/build-stories.ts' })
}

// ---- Tổng theo đề cương: 300 + 200 + 500 = 1000 từ; viết tay 100 chữ HSK 2 + 150 chữ HSK 3 ----
const WORD_TOTAL: Record<number, number> = { 1: 300, 2: 200, 3: 500 }
for (const level of [1, 2, 3]) {
  const n = (JSON.parse(readFileSync(`public/data/words-hsk${level}.json`, 'utf8')) as unknown[]).length
  if (n !== WORD_TOTAL[level]) res.errors.push({ where: `Từ vựng HSK ${level}`, msg: `Có ${n} từ (cần ${WORD_TOTAL[level]})` })
}
const chars = JSON.parse(readFileSync('public/data/chars.json', 'utf8')) as { writeLevel: number | null }[]
for (const [level, need] of [[2, 100], [3, 150]]) {
  const n = chars.filter((c) => c.writeLevel === level).length
  if (n !== need) res.errors.push({ where: `Chữ viết tay HSK ${level}`, msg: `Có ${n} chữ (cần ${need})` })
}

printIssues(res, process.argv.includes('--all'))
if (res.errors.length) {
  console.error(`\n✗ validate-content: ${res.errors.length} lỗi, ${res.warnings.length} lưu ý`)
  process.exit(1)
}
console.log(`✓ validate-content: không có lỗi (${lessonCount} bài, ${grammarCount} điểm ngữ pháp, ${storyCount} truyện, ${res.warnings.length} lưu ý)`)
