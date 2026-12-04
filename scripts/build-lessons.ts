// Tạo bài học HSK 1–3 từ nguồn data/curated/hsk{n}/ (lessons.txt, grammar.txt) và đề cương ngữ pháp.
// Chạy sau build-data: node scripts/build-lessons.ts
//   → src/content/hsk{n}/lessons/*.json, src/content/hsk{n}/meta.json, public/data/grammar-hsk{n}.json,
//     public/data/sentences-hsk{n}.json; ghi câu ví dụ và bài học vào public/data/words-hsk{n}.json
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Word } from '../src/data/types.ts'
import { buildLevel, hasSource, type Level } from './lessons/build.ts'
import { printIssues } from './lessons/report.ts'

let failed = false
for (const level of [1, 2, 3] as Level[]) {
  if (!hasSource(level)) continue
  const res = buildLevel(level)
  printIssues(res)
  if (res.errors.length) {
    console.error(`\n✗ HSK ${level}: ${res.errors.length} lỗi — chưa ghi file. Sửa nguồn rồi chạy lại.`)
    failed = true
    continue
  }
  const dir = path.resolve(`src/content/hsk${level}/lessons`)
  mkdirSync(dir, { recursive: true })
  for (const f of readdirSync(dir)) rmSync(path.join(dir, f))
  for (const l of res.lessons) writeFileSync(path.join(dir, `${l.id}.json`), JSON.stringify(l) + '\n')
  writeFileSync(`src/content/hsk${level}/meta.json`, JSON.stringify(res.meta, null, 1) + '\n')
  writeFileSync(`public/data/grammar-hsk${level}.json`, JSON.stringify(res.grammar) + '\n')
  writeFileSync(`public/data/sentences-hsk${level}.json`, JSON.stringify(res.sentences) + '\n')

  const wordsFile = `public/data/words-hsk${level}.json`
  const words = JSON.parse(readFileSync(wordsFile, 'utf8')) as Word[]
  for (const w of words) {
    const info = res.wordInfo.get(w.id)
    w.lessonId = info?.lessonId ?? null
    w.examples = (info?.examples ?? []).map(({ zh, pinyin, vi }) => ({ zh, pinyin, vi }))
  }
  writeFileSync(wordsFile, JSON.stringify(words) + '\n')
  console.log(`✓ HSK ${level}: ${res.lessons.length} bài, ${res.grammar.length} điểm ngữ pháp, ${res.wordInfo.size} từ có câu ví dụ`)
}
if (failed) process.exit(1)
