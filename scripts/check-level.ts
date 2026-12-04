// Xem nhanh lỗi nguồn của một cấp: node scripts/check-level.ts 2 [--warn] [--grep chuỗi]
import { buildLevel, type Level } from './lessons/build.ts'
const level = Number(process.argv[2] ?? 1) as Level
const g = process.argv.indexOf('--grep')
const pat = g > 0 ? process.argv[g + 1] : ''
const r = buildLevel(level)
for (const e of r.errors) if (!pat || (e.where + e.msg).includes(pat)) console.log('LỖI ', e.where, e.msg)
if (process.argv.includes('--warn')) for (const w of r.warnings) if (!pat || (w.where + w.msg).includes(pat)) console.log('lưu ý', w.where, w.msg)
console.log(`HSK ${level}: ${r.errors.length} lỗi, ${r.warnings.length} lưu ý, ${r.lessons.length} bài, ${r.grammar.length} ngữ pháp`)
