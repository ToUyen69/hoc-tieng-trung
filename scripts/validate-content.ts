// Kiểm tra nội dung bài học HSK: chạy: npm run validate-content (thêm -- --all để xem cả lưu ý)
//  - mỗi từ HSK 1 nằm đúng một bài, mỗi bài 15 từ, mỗi từ có 2 câu ví dụ
//  - đủ 70 điểm ngữ pháp HSK 1, mỗi điểm gán vào đúng một bài, có bảng, giải thích, ≥ 2 câu luyện
//  - câu ví dụ / hội thoại / câu luyện chỉ dùng từ trong phạm vi HSK 1 (và vài tên riêng cho phép)
//  - đáp án hợp lệ; file bài học đã tạo khớp với nguồn (đã chạy build-lessons)
// Lưu ý (không phải lỗi): câu dùng từ của bài sau, bài không đúng 15 từ...
import { existsSync, readFileSync } from 'node:fs'
import { buildHsk1 } from './lessons/build.ts'
import { printIssues } from './lessons/report.ts'
import { buildStories } from './stories/build.ts'

const res = buildHsk1()
if (res.grammar.length !== 70) res.errors.push({ where: 'Ngữ pháp', msg: `Có ${res.grammar.length}/70 điểm ngữ pháp HSK 1` })
if (res.lessons.length !== 20) res.warnings.push({ where: 'Bài học', msg: `Có ${res.lessons.length} bài HSK 1 (dự kiến 20)` })

for (const l of res.lessons) {
  const file = `src/content/hsk1/lessons/${l.id}.json`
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

// ---- Truyện đọc: mỗi cấp có file nguồn cần ≥ 15 truyện, chỉ dùng từ trong cấp ----
let storyCount = 0
for (const level of [1, 2, 3]) {
  const st = buildStories(level)
  if (!st.stories.length && !st.errors.length) continue
  res.errors.push(...st.errors)
  res.warnings.push(...st.warnings)
  storyCount += st.stories.length
  const out = `public/data/stories-hsk${level}.json`
  if (!existsSync(out) || readFileSync(out, 'utf8') !== JSON.stringify(st.stories) + '\n')
    res.errors.push({ where: out, msg: 'File truyện cũ hơn nguồn — chạy: node scripts/build-stories.ts' })
}

printIssues(res, process.argv.includes('--all'))
if (res.errors.length) {
  console.error(`\n✗ validate-content: ${res.errors.length} lỗi, ${res.warnings.length} lưu ý`)
  process.exit(1)
}
console.log(`✓ validate-content: không có lỗi (${res.lessons.length} bài, ${res.grammar.length} điểm ngữ pháp, ${storyCount} truyện, ${res.warnings.length} lưu ý)`)
