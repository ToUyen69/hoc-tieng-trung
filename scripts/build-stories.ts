// Tạo truyện đọc phân cấp: node scripts/build-stories.ts → public/data/stories-hsk{n}.json
import { writeFileSync } from 'node:fs'
import { buildStories } from './stories/build.ts'
import { printIssues } from './lessons/report.ts'

let failed = false
for (const level of [1, 2, 3]) {
  const res = buildStories(level)
  if (!res.stories.length && !res.errors.length) continue
  printIssues({ errors: res.errors, warnings: res.warnings } as Parameters<typeof printIssues>[0])
  if (res.errors.length) {
    failed = true
    continue
  }
  writeFileSync(`public/data/stories-hsk${level}.json`, JSON.stringify(res.stories) + '\n')
  console.log(`✓ HSK ${level}: ${res.stories.length} truyện`)
}
if (failed) {
  console.error('✗ Có lỗi trong truyện — chưa ghi file của cấp bị lỗi.')
  process.exit(1)
}
