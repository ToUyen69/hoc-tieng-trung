// Tạo bài học HSK 1 từ nguồn data/curated/hsk1/ (lessons.txt, grammar.txt) và đề cương ngữ pháp.
// Chạy sau build-data: node scripts/build-lessons.ts
//   → src/content/hsk1/lessons/*.json, src/content/hsk1/meta.json, public/data/grammar-hsk1.json
//   → ghi câu ví dụ và bài học vào public/data/words-hsk1.json
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Word } from '../src/data/types.ts'
import { buildHsk1 } from './lessons/build.ts'
import { printIssues } from './lessons/report.ts'

const res = buildHsk1()
printIssues(res)
if (res.errors.length) {
  console.error(`\n✗ Có ${res.errors.length} lỗi — chưa ghi file. Sửa nguồn rồi chạy lại.`)
  process.exit(1)
}

const dir = path.resolve('src/content/hsk1/lessons')
mkdirSync(dir, { recursive: true })
for (const f of readdirSync(dir)) rmSync(path.join(dir, f))
for (const l of res.lessons) writeFileSync(path.join(dir, `${l.id}.json`), JSON.stringify(l) + '\n')
writeFileSync('src/content/hsk1/meta.json', JSON.stringify(res.meta, null, 1) + '\n')
writeFileSync('public/data/grammar-hsk1.json', JSON.stringify(res.grammar) + '\n')
writeFileSync('public/data/sentences-hsk1.json', JSON.stringify(res.sentences) + '\n')

const wordsFile = 'public/data/words-hsk1.json'
const words = JSON.parse(readFileSync(wordsFile, 'utf8')) as Word[]
for (const w of words) {
  const info = res.wordInfo.get(w.id)
  w.lessonId = info?.lessonId ?? null
  w.examples = (info?.examples ?? []).map(({ zh, pinyin, vi }) => ({ zh, pinyin, vi }))
}
writeFileSync(wordsFile, JSON.stringify(words) + '\n')
console.log(`✓ ${res.lessons.length} bài, ${res.grammar.length} điểm ngữ pháp, ${res.wordInfo.size} từ có câu ví dụ`)
