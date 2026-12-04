// Xem nhanh lỗi truyện của một cấp: node scripts/check-stories.ts 2
import { buildStories } from './stories/build.ts'
const level = Number(process.argv[2] ?? 1)
const r = buildStories(level)
for (const e of r.errors) console.log('LỖI ', e.where, e.msg)
console.log(`Truyện HSK ${level}: ${r.stories.length} truyện, ${r.errors.length} lỗi, ${r.warnings.length} lưu ý`)
